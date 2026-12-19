'use client';

import {
  AlertCircle,
  Check,
  Pause,
  PhoneOff,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useState } from 'react';
import type { IslandParams, IslandStateId } from '@/lib/islandPresets';

interface DynamicIslandProps {
  params: IslandParams;
  state: IslandStateId;
  onStateChange?: (next: IslandStateId) => void;
  /** Compact static mode for home preview card (no interactive buttons inside button) */
  previewOnly?: boolean;
}

function getDimensions(state: IslandStateId, size: IslandParams['size']) {
  const s = size === 'compact' ? 0.88 : size === 'roomy' ? 1.12 : 1;
  switch (state) {
    case 'idle':
      return { w: Math.round(136 * s), h: Math.round(38 * s), r: 999, split: false };
    case 'upload':
      return { w: Math.round(256 * s), h: Math.round(46 * s), r: 999, split: true };
    case 'timer':
      return { w: Math.round(196 * s), h: Math.round(44 * s), r: 999, split: true };
    case 'success':
      return { w: Math.round(226 * s), h: Math.round(46 * s), r: 999, split: false };
    case 'error':
      return { w: Math.round(268 * s), h: Math.round(48 * s), r: 999, split: false };
    case 'call':
      return { w: Math.round(344 * s), h: Math.round(88 * s), r: 30, split: false };
  }
}

export function DynamicIsland({
  params,
  state,
  onStateChange,
  previewOnly = false,
}: DynamicIslandProps) {
  const filterId = useId().replace(/:/g, '');
  const [uploadPct, setUploadPct] = useState(38);
  const [elapsedSec, setElapsedSec] = useState(252);
  const [timerRunning, setTimerRunning] = useState(true);

  useEffect(() => {
    if (state !== 'upload' || previewOnly) return;
    const id = setInterval(() => {
      setUploadPct((prev) => {
        if (prev >= 100) return 18;
        return Math.min(100, prev + 3);
      });
    }, 150);
    return () => clearInterval(id);
  }, [state, previewOnly]);

  useEffect(() => {
    if (state !== 'timer' || !timerRunning) return;
    const id = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [state, timerRunning]);

  const dim = getDimensions(state, params.size);
  const isSplit = params.gooSplit && dim.split;
  const satSize = isSplit ? dim.h : 0;
  const gap = isSplit ? params.splitGap : 0;

  const spring = {
    type: 'spring' as const,
    stiffness: params.stiffness,
    damping: params.damping,
    mass: params.mass,
  };

  const isLight = params.surface === 'light';
  const isGlass = params.surface === 'glass';
  const isTitanium = params.surface === 'titanium';

  const bgStyle = isGlass
    ? `${params.pillColor}b8`
    : isTitanium
      ? `linear-gradient(170deg, #434852 0%, ${params.pillColor} 58%, #16181e 100%)`
      : params.pillColor;

  const borderStyle = isLight
    ? `1px solid rgba(15, 18, 24, ${Math.min(0.24, (params.rimStrength / 100) * 0.16)})`
    : `1px solid rgba(255, 255, 255, ${(params.rimStrength / 100).toFixed(2)})`;

  const shadowStyle = isLight
    ? `0 18px 40px rgba(0, 0, 0, ${((params.shadowStrength / 100) * 0.22).toFixed(2)}), 0 4px 12px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)`
    : `0 24px 56px rgba(0, 0, 0, ${((params.shadowStrength / 100) * 0.72).toFixed(2)}), 0 6px 16px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, ${((params.rimStrength / 100) * 0.7).toFixed(2)})`;

  const timerText = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(elapsedSec % 60).padStart(2, '0')}`;
  const blurFilter = `blur(${params.contentBlur}px)`;

  const contentTransition = {
    duration: 0.24,
    ease: [0.16, 1, 0.3, 1] as const,
  };

  return (
    <motion.div
      animate={state === 'error' ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }}
      transition={state === 'error' ? { duration: 0.42, ease: 'easeOut' } : { duration: 0.2 }}
      className="relative flex items-center justify-center select-none"
    >
      {/* Hidden SVG goo filter used ONLY on background silhouette so text stays razor sharp */}
      {params.gooSplit && !isGlass && (
        <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
          <defs>
            <filter id={`goo-${filterId}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
                result="goo"
              />
            </filter>
          </defs>
        </svg>
      )}

      {/* Elastic gooey silhouette bridge layer behind crisp content */}
      {params.gooSplit && !isGlass && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          style={{ filter: `url(#goo-${filterId})` }}
        >
          <motion.div
            animate={{ width: dim.w, height: dim.h, borderRadius: dim.r }}
            transition={spring}
            style={{ background: params.pillColor }}
          />
          <motion.div
            animate={{
              width: isSplit ? dim.h : 0,
              height: isSplit ? dim.h : dim.h * 0.6,
              marginLeft: isSplit ? gap : -Math.min(18, dim.h * 0.4),
              opacity: isSplit ? 1 : 0,
            }}
            transition={spring}
            className="rounded-full shrink-0"
            style={{ background: params.pillColor }}
          />
        </div>
      )}

      {/* Crisp main adaptive pill body */}
      <motion.div
        animate={{ width: dim.w, height: dim.h, borderRadius: dim.r }}
        transition={spring}
        className="relative overflow-hidden flex items-center shrink-0"
        style={{
          background: bgStyle,
          color: params.inkColor,
          backdropFilter: isGlass ? 'blur(22px) saturate(180%)' : undefined,
          WebkitBackdropFilter: isGlass ? 'blur(22px) saturate(180%)' : undefined,
          border: borderStyle,
          boxShadow: shadowStyle,
        }}
      >
        {/* Subtle inner specular edge sheen */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-0 h-[1px]"
          style={{
            background: isLight
              ? 'linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)'
              : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.34), transparent)',
          }}
        />

        <AnimatePresence mode="wait" initial={false}>
          {state === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.9, filter: blurFilter }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.92, filter: blurFilter }}
              transition={contentTransition}
              className="w-full px-4 flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span className="relative flex w-2 h-2 shrink-0">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    background: params.accentColor,
                    boxShadow: `0 0 8px ${params.accentColor}`,
                  }}
                />
              </span>
              <span className="text-[12px] font-medium tracking-[-0.01em] truncate">
                {params.idleLabel || 'Synced'}
              </span>
            </motion.div>
          )}

          {state === 'upload' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, scale: 0.92, filter: blurFilter }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.92, filter: blurFilter }}
              transition={contentTransition}
              className="w-full px-4 flex items-center gap-2.5 whitespace-nowrap"
            >
              <Upload
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: params.accentColor }}
              />
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-[11.5px] leading-none">
                  <span className="font-medium truncate">
                    {params.uploadLabel || 'report-q4.pdf'}
                  </span>
                  <span
                    className="font-mono tabular-nums text-[10.5px] font-semibold shrink-0"
                    style={{ color: params.accentColor }}
                  >
                    {uploadPct}%
                  </span>
                </div>
                <div
                  className="w-full h-[3px] rounded-full overflow-hidden"
                  style={{
                    background: isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.14)',
                  }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{
                      width: `${uploadPct}%`,
                      background: params.accentColor,
                      boxShadow: `0 0 8px ${params.accentColor}aa`,
                    }}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {state === 'timer' && (
            <motion.div
              key="timer"
              initial={{ opacity: 0, scale: 0.92, filter: blurFilter }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.92, filter: blurFilter }}
              transition={contentTransition}
              className="w-full px-4 flex items-center justify-between gap-2 whitespace-nowrap"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    background: params.accentColor,
                    boxShadow: `0 0 8px ${params.accentColor}`,
                  }}
                />
                <span className="text-[12px] font-medium opacity-80">Focus</span>
              </div>
              <span
                className="font-mono tabular-nums text-[13.5px] font-semibold tracking-tight"
                style={{ color: params.accentColor }}
              >
                {timerText}
              </span>
            </motion.div>
          )}

          {state === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.88, filter: blurFilter }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.92, filter: blurFilter }}
              transition={contentTransition}
              className="w-full px-4 flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <motion.span
                initial={{ scale: 0.4, rotate: -25 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 460, damping: 20, delay: 0.05 }}
                className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0"
              >
                <Check className="w-3 h-3 stroke-[2.8]" />
              </motion.span>
              <span className="text-[12.5px] font-semibold tracking-[-0.01em] truncate">
                {params.successLabel || 'Saved to cloud'}
              </span>
            </motion.div>
          )}

          {state === 'error' && (
            <motion.div
              key="error"
              initial={{ opacity: 0, scale: 0.92, filter: blurFilter }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.92, filter: blurFilter }}
              transition={contentTransition}
              className="w-full px-4 flex items-center justify-between gap-2 whitespace-nowrap"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="text-[12px] font-medium truncate">
                  {params.errorLabel || 'Upload failed'}
                </span>
              </div>
              {!previewOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setUploadPct(16);
                    onStateChange?.('upload');
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 flex items-center gap-1 transition-colors shrink-0"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Retry</span>
                </button>
              )}
            </motion.div>
          )}

          {state === 'call' && (
            <motion.div
              key="call"
              initial={{ opacity: 0, scale: 0.93, filter: blurFilter }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.94, filter: blurFilter }}
              transition={contentTransition}
              className="w-full px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center text-[13px] font-bold"
                  style={{
                    background: `linear-gradient(135deg, ${params.accentColor}, ${isLight ? '#1e293b' : '#0f172a'})`,
                    color: '#ffffff',
                  }}
                >
                  DK
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold leading-tight truncate">
                    {params.callLabel || 'Design Review'}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[11px] opacity-65 font-mono tabular-nums">
                      {timerText}
                    </span>
                    <div className="flex items-end gap-[2px] h-2.5" aria-hidden="true">
                      {[0.4, 0.9, 0.55, 1, 0.65].map((h, i) => (
                        <motion.span
                          key={i}
                          animate={{ height: ['25%', `${Math.round(h * 100)}%`, '30%'] }}
                          transition={{
                            repeat: Infinity,
                            duration: 0.8 + i * 0.14,
                            ease: 'easeInOut',
                          }}
                          className="w-[2px] rounded-full"
                          style={{ background: params.accentColor }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {!previewOnly && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStateChange?.('idle')}
                    aria-label="End live session"
                    className="w-9 h-9 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center transition-colors"
                  >
                    <PhoneOff className="w-4 h-4" />
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Detached satellite pill splitting out horizontally */}
      <motion.div
        animate={{
          width: satSize,
          height: dim.h,
          marginLeft: isSplit ? gap : 0,
          opacity: isSplit ? 1 : 0,
          scale: isSplit ? 1 : 0.4,
        }}
        transition={spring}
        className="rounded-full shrink-0 overflow-hidden flex items-center justify-center"
        style={{
          background: bgStyle,
          color: params.inkColor,
          backdropFilter: isGlass ? 'blur(22px) saturate(180%)' : undefined,
          WebkitBackdropFilter: isGlass ? 'blur(22px) saturate(180%)' : undefined,
          border: isSplit ? borderStyle : '0px solid transparent',
          boxShadow: isSplit ? shadowStyle : 'none',
          pointerEvents: isSplit && !previewOnly ? 'auto' : 'none',
        }}
      >
        {state === 'timer' && !previewOnly && (
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
            className="w-full h-full flex items-center justify-center hover:opacity-80 transition-opacity"
            style={{ color: params.accentColor }}
          >
            {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        )}
        {state === 'timer' && previewOnly && (
          <Pause className="w-3.5 h-3.5" style={{ color: params.accentColor }} />
        )}
        {state === 'upload' && (
          <div className="relative w-5 h-5 flex items-center justify-center">
            <span
              className="absolute inset-0 rounded-full"
              style={{
                background: `conic-gradient(${params.accentColor} ${uploadPct * 3.6}deg, rgba(128,128,128,0.22) 0deg)`,
                WebkitMaskImage: 'radial-gradient(circle, transparent 54%, black 58%)',
                maskImage: 'radial-gradient(circle, transparent 54%, black 58%)',
              }}
            />
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
