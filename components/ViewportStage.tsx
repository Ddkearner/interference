'use client';

import {
  Crosshair,
  Eye,
  EyeOff,
  Pause,
  Play,
  Repeat,
  RotateCcw,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ASPECT_RATIOS } from '@/lib/presets';
import type { AspectRatioId, InterferenceParams } from '@/types/interference';

interface ViewportStageProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  aspectRatio: AspectRatioId;
  params: InterferenceParams;
  isPlaying: boolean;
  isLooping: boolean;
  progress: number;
  webglError: string | null;
  onTogglePlay: () => void;
  onToggleLoop: () => void;
  onRestart: () => void;
  onScrub: (progress: number) => void;
  onSourceMove: (x: number, y: number) => void;
  onAngleChange: (angleDeg: number) => void;
  onToggleTimingMode: () => void;
  onQuickDropFiles: (files: FileList) => void;
}

export function ViewportStage({
  canvasRef,
  aspectRatio,
  params,
  isPlaying,
  isLooping,
  progress,
  webglError,
  onTogglePlay,
  onToggleLoop,
  onRestart,
  onScrub,
  onSourceMove,
  onAngleChange,
  onToggleTimingMode,
  onQuickDropFiles,
}: ViewportStageProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [showGuides, setShowGuides] = useState(true);
  const [dragging, setDragging] = useState<'source' | 'angle' | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const dims = ASPECT_RATIOS[aspectRatio];

  const getNormalizedCoords = useCallback((clientX: number, clientY: number) => {
    const el = frameRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    return { x, y };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-angle-handle="true"]')) {
      setDragging('angle');
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      return;
    }
    const coords = getNormalizedCoords(e.clientX, e.clientY);
    if (!coords) return;
    setDragging('source');
    onSourceMove(coords.x, coords.y);
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const coords = getNormalizedCoords(e.clientX, e.clientY);
    if (!coords) return;
    if (dragging === 'source') {
      onSourceMove(coords.x, coords.y);
    } else if (dragging === 'angle') {
      const dx = (coords.x - params.sourceX) * dims.width;
      const dy = (coords.y - params.sourceY) * dims.height;
      if (Math.hypot(dx, dy) > 8) {
        const deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
        onAngleChange(deg);
      }
    }
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  // Spacebar toggles play/pause when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        onTogglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        onRestart();
      } else if (e.key === 'g' || e.key === 'G') {
        setShowGuides((s) => !s);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onTogglePlay, onRestart]);

  // Compute angle handle position for Arc mode
  const angleRad = (params.arcAngle * Math.PI) / 180;
  const handleDistPct = 14;
  const handleX = params.sourceX * 100 + Math.cos(angleRad) * handleDistPct * (dims.height / dims.width);
  const handleY = params.sourceY * 100 + Math.sin(angleRad) * handleDistPct;

  return (
    <section
      aria-label="Live transition viewport"
      className="flex-1 min-w-0 flex flex-col justify-between bg-[#09090c] p-4 sm:p-6 gap-4 lg:h-[calc(100vh-56px)]"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files?.length) {
          onQuickDropFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Centered aspect-ratio stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center relative">
        <div
          ref={frameRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative rounded-xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.65)] ring-1 transition-shadow select-none touch-none ${
            isDragOver ? 'ring-[#f08a6c] ring-2' : 'ring-white/[0.1]'
          } ${!params.showBackdrop ? 'checkerboard' : 'bg-[#0c0c10]'} cursor-crosshair`}
          style={{
            aspectRatio: `${dims.width} / ${dims.height}`,
            width: '100%',
            maxWidth: aspectRatio === '9:16' ? '360px' : aspectRatio === '1:1' ? '620px' : '980px',
            maxHeight: 'calc(100vh - 180px)',
          }}
        >
          <canvas
            ref={canvasRef}
            width={dims.width}
            height={dims.height}
            className="w-full h-full block"
          />

          {/* WebGL fallback message if unavailable */}
          {webglError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#121218]/95 p-6 text-center">
              <p className="text-[15px] font-semibold text-white">WebGL2 preview unavailable</p>
              <p className="text-[13px] text-[#a4a4b0] mt-2 max-w-sm">{webglError}</p>
            </div>
          )}

          {/* Drag-and-drop visual cue */}
          {isDragOver && (
            <div className="absolute inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center pointer-events-none">
              <div className="px-5 py-3 rounded-xl bg-[#181820] border border-[#f08a6c]/60 text-[13px] font-medium text-white">
                Drop 1 or 2 images to swap layers
              </div>
            </div>
          )}

          {/* Interactive Source Point & Arc Direction overlay */}
          {showGuides && !webglError && (
            <div className="absolute inset-0 pointer-events-none">
              {params.waveShape === 'arc' && (
                <svg
                  className="w-full h-full absolute inset-0 overflow-visible"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <line
                    x1={params.sourceX * 100}
                    y1={params.sourceY * 100}
                    x2={handleX}
                    y2={handleY}
                    stroke="rgba(255,255,255,0.68)"
                    strokeWidth="0.35"
                    strokeDasharray="1.2 1.2"
                  />
                </svg>
              )}

              {/* Source crosshair handle */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${params.sourceX * 100}%`,
                  top: `${params.sourceY * 100}%`,
                }}
              >
                <div className="w-6 h-6 rounded-full border border-white/85 bg-black/30 backdrop-blur-[2px] flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>
              </div>

              {/* Arc angle drag handle */}
              {params.waveShape === 'arc' && (
                <div
                  data-angle-handle="true"
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#f08a6c] border-2 border-white shadow-lg cursor-grab active:cursor-grabbing"
                  style={{
                    left: `${Math.max(4, Math.min(96, handleX))}%`,
                    top: `${Math.max(4, Math.min(96, handleY))}%`,
                  }}
                  title="Drag to rotate arc angle"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Transport Bar */}
      <div className="shrink-0 w-full max-w-[980px] mx-auto px-4 py-2.5 rounded-xl bg-[#111116] border border-white/[0.08] flex flex-wrap sm:flex-nowrap items-center gap-3">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause transition' : 'Play transition'}
            className="w-8 h-8 rounded-lg bg-[#f5f5f7] hover:bg-white text-[#09090c] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={onRestart}
            title="Replay wave (R)"
            aria-label="Replay wave"
            className="w-8 h-8 rounded-lg text-[#a4a4b0] hover:text-white hover:bg-white/[0.07] flex items-center justify-center transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleLoop}
            title={isLooping ? 'Loop on' : 'Loop off'}
            aria-label="Toggle loop"
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
              isLooping
                ? 'bg-white/[0.12] text-white'
                : 'text-[#7c7c88] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Scrubber */}
        <div className="flex-1 min-w-[140px] flex items-center gap-3">
          <span className="font-mono tabular-nums text-[11px] text-[#a4a4b0] w-9 text-right shrink-0">
            {Math.round(progress * 100)}%
          </span>
          <div className="relative flex-1 flex items-center">
            <div
              className="pointer-events-none absolute left-0 h-[3px] rounded-full bg-[#f08a6c]"
              style={{ width: `${Math.max(0, Math.min(100, progress * 100))}%` }}
            />
            <input
              type="range"
              className="studio-slider relative z-10"
              min={0}
              max={1}
              step={0.002}
              value={progress}
              onChange={(e) => onScrub(parseFloat(e.target.value))}
              aria-label="Transition progress"
            />
          </div>
        </div>

        {/* Right transport controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTimingMode}
            className="px-2.5 py-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.11] text-[11.5px] font-medium text-[#d6d6de] whitespace-nowrap transition-colors"
          >
            {params.timingMode === 'automatic' ? 'Auto' : 'Manual'}
          </button>

          <button
            type="button"
            onClick={() => setShowGuides((g) => !g)}
            title={showGuides ? 'Hide source crosshair (G)' : 'Show source crosshair (G)'}
            aria-label="Toggle source guides"
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
              showGuides
                ? 'bg-white/[0.1] text-white'
                : 'text-[#7c7c88] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {showGuides ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>

          <div className="hidden xl:flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#7a7a86] pl-1 border-l border-white/[0.08]">
            <Crosshair className="w-3 h-3" />
            <span>
              {Math.round(params.sourceX * 100)},{Math.round(params.sourceY * 100)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
