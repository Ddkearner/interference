'use client';

import { Code2, RotateCcw, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { makeStateMorphExport, type LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { SegmentedControl, SliderRow } from '@/components/ControlRow';

interface StateMorphsLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type MorphVariant = 'morph' | 'dither' | 'curtain' | 'shimmer';

export function StateMorphsLab({ brandName, onExport }: StateMorphsLabProps) {
  const [variant, setVariant] = useState<MorphVariant>('morph');
  const [speed, setSpeed] = useState(1.0);
  const [accent, setAccent] = useState('#c084fc');
  const [active, setActive] = useState(false);
  const [shimmerKey, setShimmerKey] = useState(0);
  const ditherCanvasRef = useRef<HTMLCanvasElement>(null);

  // Live crisp Bayer-style pixel dissolve animation on Canvas2D
  useEffect(() => {
    if (variant !== 'dither') return;
    const canvas = ditherCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cell = 12;
    const cols = Math.ceil(w / cell);
    const rows = Math.ceil(h / cell);
    const bayer4 = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ];

    let raf = 0;
    const target = active ? 1 : 0;
    let progress = active ? 0 : 1;
    const start = performance.now();
    const durMs = 900 / Math.max(speed, 0.35);

    const draw = (now: number) => {
      const k = Math.min(1, (now - start) / durMs);
      progress = active ? k : 1 - k;

      // Base state gradient
      const bgA = ctx.createLinearGradient(0, 0, w, h);
      bgA.addColorStop(0, '#12131a');
      bgA.addColorStop(1, '#1d1e2b');
      ctx.fillStyle = bgA;
      ctx.fillRect(0, 0, w, h);

      // Revealed state gradient through crisp Bayer dither cells
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const threshold = (bayer4[r % 4][c % 4] + 0.5) / 16;
          const diagBias = (c / cols) * 0.45 + (r / rows) * 0.15;
          const local = progress * 1.65 - diagBias;
          if (local > threshold) {
            const hueT = (c / cols) * 0.5 + (r / rows) * 0.5;
            ctx.fillStyle = hueT < 0.5 ? accent : '#ff8fb8';
            ctx.fillRect(c * cell, r * cell, cell, cell);
          }
        }
      }

      if (Math.abs(progress - target) > 0.001 && k < 1) {
        raf = requestAnimationFrame(draw);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [variant, active, speed, accent]);

  const durSec = 0.68 / Math.max(speed, 0.35);

  return (
    <div className="space-y-5">
      {/* Live stage */}
      <div className="relative w-full h-[430px] sm:h-[470px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0a0a0e] flex items-center justify-center p-8">
        {variant === 'morph' && (
          <div className="relative w-full h-full flex items-center justify-center">
            {!active ? (
              <motion.button
                layoutId="morph-card-shell"
                type="button"
                onClick={() => setActive(true)}
                transition={{ duration: durSec, ease: [0.16, 1, 0.3, 1] }}
                className="w-72 p-6 rounded-2xl bg-[#16161f] border border-white/[0.12] text-left shadow-2xl cursor-pointer hover:border-white/[0.24]"
              >
                <motion.div
                  layoutId="morph-dot"
                  className="w-10 h-10 rounded-xl mb-4"
                  style={{ background: `linear-gradient(135deg, ${accent}, #38bdf8)` }}
                />
                <motion.h3 layoutId="morph-title" className="text-[18px] font-semibold text-white">
                  Launch preview
                </motion.h3>
                <p className="text-[13px] text-[#8e8e9b] mt-1">Click to morph smoothly into a full sheet.</p>
              </motion.button>
            ) : (
              <motion.div
                layoutId="morph-card-shell"
                transition={{ duration: durSec, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-lg p-8 rounded-3xl bg-[#16161f] border border-white/[0.16] shadow-2xl space-y-5"
              >
                <div className="flex items-start justify-between">
                  <motion.div
                    layoutId="morph-dot"
                    className="w-14 h-14 rounded-2xl"
                    style={{ background: `linear-gradient(135deg, ${accent}, #38bdf8)` }}
                  />
                  <button
                    type="button"
                    onClick={() => setActive(false)}
                    aria-label="Close modal"
                    className="p-2 rounded-full bg-white/[0.08] text-white hover:bg-white/[0.15]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  <motion.h3 layoutId="morph-title" className="text-[28px] font-bold text-white tracking-tight">
                    Launch preview
                  </motion.h3>
                  <p className="text-[14px] text-[#a4a4b0] leading-relaxed">
                    Every corner, shadow, title, and icon interpolates in a single shared-element morph with zero jarring pop-ins.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActive(false)}
                  className="px-5 py-2.5 rounded-xl bg-white text-[#09090c] text-[13px] font-semibold"
                >
                  Collapse card
                </button>
              </motion.div>
            )}
          </div>
        )}

        {variant === 'dither' && (
          <div className="relative w-full h-full rounded-xl overflow-hidden flex items-center justify-center">
            <canvas
              ref={ditherCanvasRef}
              width={860}
              height={420}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="relative z-10 text-center space-y-4">
              <div className="font-display text-[36px] sm:text-[48px] font-bold text-white tracking-tight drop-shadow-lg">
                {active ? 'Revealed State' : 'Original State'}
              </div>
              <button
                type="button"
                onClick={() => setActive((v) => !v)}
                className="px-6 py-2.5 rounded-full bg-white text-[#09090c] text-[13px] font-semibold shadow-xl cursor-pointer"
              >
                {active ? 'Dissolve back' : 'Trigger dither'}
              </button>
            </div>
          </div>
        )}

        {variant === 'curtain' && (
          <div className="relative w-full h-full rounded-xl overflow-hidden bg-[#12121a] border border-white/[0.08] flex items-center justify-center">
            <div className="text-center space-y-2 z-10 relative">
              <div className="text-[13px] text-[#8e8e9b]">{brandName || 'Deepak'} · Page A</div>
              <h3 className="font-display text-[42px] font-bold text-white">Before Curtain</h3>
            </div>

            <motion.div
              initial={false}
              animate={{
                clipPath: active
                  ? 'circle(150% at 50% 100%)'
                  : 'circle(0% at 50% 100%)',
              }}
              transition={{ duration: durSec * 1.15, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 flex flex-col items-center justify-center z-20"
              style={{
                background: `radial-gradient(circle at 30% 25%, #ffffff40, transparent 45%), linear-gradient(135deg, ${accent}, #0ea5e9)`,
              }}
            >
              <div className="text-[13px] text-white/80">{brandName || 'Deepak'} · Page B</div>
              <h3 className="font-display text-[42px] font-bold text-white mt-1">After Curtain</h3>
            </motion.div>

            <button
              type="button"
              onClick={() => setActive((v) => !v)}
              className="absolute bottom-6 z-30 px-6 py-2.5 rounded-full bg-white text-[#09090c] text-[13px] font-semibold shadow-xl cursor-pointer"
            >
              {active ? 'Wipe back' : 'Sweep curtain'}
            </button>
          </div>
        )}

        {variant === 'shimmer' && (
          <div key={shimmerKey} className="relative w-full max-w-[300px] h-[340px] rounded-2xl overflow-hidden border border-white/[0.12] bg-[#14141c]">
            <motion.div
              initial={{ filter: 'blur(26px)', scale: 1.08, opacity: 0.35 }}
              animate={{ filter: 'blur(0px)', scale: 1, opacity: 1 }}
              transition={{ duration: durSec * 1.85, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 20% 20%, #3b82f6, transparent 50%), radial-gradient(circle at 80% 30%, ${accent}, transparent 52%), radial-gradient(circle at 75% 85%, #fb923c, transparent 55%), #2e1065`,
              }}
            />
            <motion.div
              initial={{ x: '-120%' }}
              animate={{ x: '160%' }}
              transition={{ duration: durSec * 1.7, ease: 'easeInOut' }}
              className="absolute inset-y-0 w-28 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent pointer-events-none"
            />
            <div className="relative z-10 h-full p-6 flex flex-col justify-between">
              <span className="text-[11.5px] font-medium text-white/80">AI Render</span>
              <div>
                <div className="font-display text-[22px] font-bold text-white">Focus Reveal</div>
                <p className="text-[12.5px] text-white/75 mt-1">Shimmer sweeps into crisp image</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShimmerKey((k) => k + 1)}
              className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/35 text-white hover:bg-black/55 backdrop-blur-sm"
              aria-label="Replay reveal"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Slim control bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end p-5 rounded-2xl bg-[#111116] border border-white/[0.07]">
        <div className="lg:col-span-5">
          <SegmentedControl<MorphVariant>
            label="Transition"
            value={variant}
            options={[
              { value: 'morph', label: 'Morph' },
              { value: 'dither', label: 'Dither' },
              { value: 'curtain', label: 'Curtain' },
              { value: 'shimmer', label: 'AI Reveal' },
            ]}
            onChange={(v) => {
              setVariant(v);
              setActive(false);
              setShimmerKey((k) => k + 1);
            }}
          />
        </div>
        <div className="lg:col-span-3">
          <SliderRow
            label="Speed"
            value={speed}
            min={0.4}
            max={2.0}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)}×`}
            onChange={setSpeed}
          />
        </div>
        <div className="lg:col-span-2 flex items-center justify-between gap-2 pb-1">
          <span className="text-[12px] text-[#a4a4b0]">Accent</span>
          <input
            type="color"
            value={accent}
            onChange={(e) => setAccent(e.target.value)}
            className="h-7 w-10 rounded border border-white/15 bg-transparent cursor-pointer p-0"
          />
        </div>
        <div className="lg:col-span-2 flex justify-end">
          <button
            type="button"
            onClick={() => onExport(makeStateMorphExport(variant, { speed, accent }, brandName))}
            className="w-full lg:w-auto px-4 py-2 rounded-lg bg-white hover:bg-white/90 text-[#09090c] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Get Code</span>
          </button>
        </div>
      </div>
    </div>
  );
}
