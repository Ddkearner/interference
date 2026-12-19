'use client';

import { Eye, EyeOff, Pause, Play, Repeat, RotateCcw } from 'lucide-react';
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
  const [showGuides, setShowGuides] = useState(false);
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

  const angleRad = (params.arcAngle * Math.PI) / 180;
  const handleDistPct = 14;
  const handleX =
    params.sourceX * 100 + Math.cos(angleRad) * handleDistPct * (dims.height / dims.width);
  const handleY = params.sourceY * 100 + Math.sin(angleRad) * handleDistPct;

  return (
    <section
      aria-label="Live transition viewport"
      className="flex-1 min-w-0 flex flex-col justify-center items-center bg-[#08080b] p-5 sm:p-8 gap-5 lg:h-[calc(100vh-56px)]"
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
      {/* Pure, unobstructed preview canvas */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center">
        <div
          ref={frameRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative rounded-2xl overflow-hidden shadow-[0_28px_90px_rgba(0,0,0,0.72)] ring-1 transition-shadow select-none touch-none ${
            isDragOver ? 'ring-[#f08a6c] ring-2' : 'ring-white/[0.08]'
          } ${!params.showBackdrop ? 'checkerboard' : 'bg-[#0b0b0f]'} cursor-crosshair`}
          style={{
            aspectRatio: `${dims.width} / ${dims.height}`,
            width: '100%',
            maxWidth: aspectRatio === '9:16' ? '360px' : aspectRatio === '1:1' ? '640px' : '1040px',
            maxHeight: 'calc(100vh - 178px)',
          }}
        >
          <canvas
            ref={canvasRef}
            width={dims.width}
            height={dims.height}
            className="w-full h-full block"
          />

          {webglError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#121218]/95 p-6 text-center">
              <p className="text-[15px] font-semibold text-white">WebGL2 preview unavailable</p>
              <p className="text-[13px] text-[#a4a4b0] mt-2 max-w-sm">{webglError}</p>
            </div>
          )}

          {isDragOver && (
            <div className="absolute inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center pointer-events-none">
              <div className="px-5 py-3 rounded-xl bg-[#181820] border border-white/20 text-[13px] font-medium text-white">
                Drop images to preview transition
              </div>
            </div>
          )}

          {/* Optional crosshair & arc guide (off by default so preview shines pure!) */}
          {(showGuides || dragging !== null) && !webglError && (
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
                    stroke="rgba(255,255,255,0.6)"
                    strokeWidth="0.3"
                    strokeDasharray="1.2 1.2"
                  />
                </svg>
              )}

              <div
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${params.sourceX * 100}%`,
                  top: `${params.sourceY * 100}%`,
                }}
              >
                <div className="w-5 h-5 rounded-full border border-white/85 bg-black/25 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>
              </div>

              {params.waveShape === 'arc' && (
                <div
                  data-angle-handle="true"
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white border-2 border-[#09090c] shadow cursor-grab active:cursor-grabbing"
                  style={{
                    left: `${Math.max(4, Math.min(96, handleX))}%`,
                    top: `${Math.max(4, Math.min(96, handleY))}%`,
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Minimal floating playback bar */}
      <div className="shrink-0 w-full max-w-[620px] px-3 py-2 rounded-full bg-[#121217]/90 border border-white/[0.08] flex items-center gap-2.5 backdrop-blur-md">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="w-7 h-7 rounded-full bg-white hover:bg-white/90 text-[#09090c] flex items-center justify-center shrink-0 transition-colors"
        >
          {isPlaying ? (
            <Pause className="w-3 h-3 fill-current" />
          ) : (
            <Play className="w-3 h-3 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onRestart}
          title="Replay (R)"
          aria-label="Replay"
          className="w-7 h-7 rounded-full text-[#8e8e9b] hover:text-white flex items-center justify-center shrink-0 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <div className="relative flex-1 flex items-center px-1">
          <div
            className="pointer-events-none absolute left-1 h-[2px] rounded-full bg-white/80"
            style={{ width: `calc(${Math.max(0, Math.min(100, progress * 100))}% - 4px)` }}
          />
          <input
            type="range"
            className="studio-slider relative z-10"
            min={0}
            max={1}
            step={0.002}
            value={progress}
            onChange={(e) => onScrub(parseFloat(e.target.value))}
            aria-label="Scrub transition"
          />
        </div>

        <span className="font-mono tabular-nums text-[11px] text-[#848492] w-8 text-right shrink-0">
          {Math.round(progress * 100)}%
        </span>

        <button
          type="button"
          onClick={onToggleLoop}
          title={isLooping ? 'Loop on' : 'Loop off'}
          aria-label="Toggle loop"
          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
            isLooping ? 'text-white bg-white/[0.1]' : 'text-[#72727e] hover:text-white'
          }`}
        >
          <Repeat className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setShowGuides((g) => !g)}
          title={showGuides ? 'Hide origin point (G)' : 'Show origin point (G)'}
          aria-label="Toggle origin guide"
          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
            showGuides ? 'text-white bg-white/[0.1]' : 'text-[#72727e] hover:text-white'
          }`}
        >
          {showGuides ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onToggleTimingMode}
          className="px-2.5 py-1 rounded-full text-[11px] font-medium text-[#b4b4c0] hover:text-white hover:bg-white/[0.06] shrink-0 transition-colors"
        >
          {params.timingMode === 'automatic' ? 'Auto' : 'Manual'}
        </button>
      </div>
    </section>
  );
}
