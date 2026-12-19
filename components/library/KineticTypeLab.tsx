'use client';

import { Code2, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { makeKineticTypeExport, type LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { SegmentedControl, SliderRow } from '@/components/ControlRow';

interface KineticTypeLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type TypeVariant = 'wave' | 'blur' | 'chroma' | 'ink';

export function KineticTypeLab({ brandName, onExport }: KineticTypeLabProps) {
  const [variant, setVariant] = useState<TypeVariant>('wave');
  const [text, setText] = useState('Interference');
  const [speed, setSpeed] = useState(1.0);
  const [intensity, setIntensity] = useState(65);
  const [playKey, setPlayKey] = useState(0);

  const chars = Array.from(text || 'Interference');
  const dur = 0.72 / Math.max(speed, 0.35);

  return (
    <div className="space-y-5">
      {/* Clean typography stage */}
      <div className="relative w-full h-[430px] sm:h-[470px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0a0a0e] flex flex-col items-center justify-center p-8">
        <div
          className="absolute inset-0 pointer-events-none opacity-65"
          style={{
            background:
              'radial-gradient(circle at 50% 60%, rgba(192,132,252,0.16), transparent 55%)',
          }}
        />

        <div key={`${variant}-${playKey}-${text}`} className="relative z-10 text-center">
          {variant === 'ink' ? (
            <svg
              viewBox="0 0 920 180"
              className="w-full max-w-[780px] h-auto overflow-visible"
              role="img"
              aria-label={text || 'Interference'}
            >
              <motion.text
                x="50%"
                y="54%"
                textAnchor="middle"
                dominantBaseline="middle"
                className="font-display font-bold"
                style={{ fontSize: Math.min(118, 920 / Math.max(chars.length * 0.68, 5)) }}
                fill="rgba(255,255,255,0)"
                stroke="#f5f5f7"
                strokeWidth="2"
                strokeDasharray="1200"
                initial={{ strokeDashoffset: 1200, fillOpacity: 0 }}
                animate={{ strokeDashoffset: 0, fillOpacity: 1 }}
                transition={{
                  strokeDashoffset: { duration: dur * 1.9, ease: [0.16, 1, 0.3, 1] },
                  fillOpacity: { duration: dur * 0.8, delay: dur * 1.15 },
                }}
              >
                {text || 'Interference'}
              </motion.text>
              <motion.text
                x="50%"
                y="54%"
                textAnchor="middle"
                dominantBaseline="middle"
                className="font-display font-bold"
                style={{ fontSize: Math.min(118, 920 / Math.max(chars.length * 0.68, 5)) }}
                fill="#f5f5f7"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: dur * 0.7, delay: dur * 1.15 }}
              >
                {text || 'Interference'}
              </motion.text>
            </svg>
          ) : (
            <div className="inline-flex flex-wrap justify-center font-display text-[44px] sm:text-[76px] font-bold tracking-tight leading-none text-white">
              {chars.map((ch, i) => {
                if (variant === 'wave') {
                  return (
                    <motion.span
                      key={i}
                      className="inline-block"
                      initial={{ opacity: 0.15, y: intensity * 0.45, scale: 0.9 }}
                      animate={{
                        opacity: 1,
                        y: [intensity * 0.45, -intensity * 0.25, 0],
                        scale: [0.9, 1.08, 1],
                      }}
                      transition={{
                        duration: dur * 1.2,
                        delay: i * 0.042,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                    >
                      {ch === ' ' ? '\u00A0' : ch}
                    </motion.span>
                  );
                }
                if (variant === 'blur') {
                  return (
                    <motion.span
                      key={i}
                      className="inline-block"
                      initial={{
                        opacity: 0,
                        y: intensity * 0.32,
                        filter: `blur(${Math.round(intensity * 0.28)}px)`,
                      }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{
                        duration: dur * 1.05,
                        delay: i * 0.036,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                    >
                      {ch === ' ' ? '\u00A0' : ch}
                    </motion.span>
                  );
                }
                return (
                  <motion.span
                    key={i}
                    className="inline-block"
                    initial={{
                      opacity: 0,
                      y: intensity * 0.2,
                      textShadow: `${-intensity * 0.18}px 0 0 #22d3ee, ${intensity * 0.18}px 0 0 #fb923c`,
                      filter: `blur(${Math.round(intensity * 0.14)}px)`,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      textShadow: '0px 0 0 transparent, 0px 0 0 transparent',
                      filter: 'blur(0px)',
                    }}
                    transition={{
                      duration: dur * 1.15,
                      delay: i * 0.035,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    {ch === ' ' ? '\u00A0' : ch}
                  </motion.span>
                );
              })}
            </div>
          )}

          <p className="mt-5 text-[14px] text-[#8e8e9b]">by {brandName || 'Deepak'}</p>
        </div>

        <button
          type="button"
          onClick={() => setPlayKey((k) => k + 1)}
          className="absolute bottom-5 right-5 px-3.5 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-[12px] font-medium text-white flex items-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay</span>
        </button>
      </div>

      {/* Slim control bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end p-5 rounded-2xl bg-[#111116] border border-white/[0.07]">
        <div className="lg:col-span-4">
          <SegmentedControl<TypeVariant>
            label="Reveal style"
            value={variant}
            options={[
              { value: 'wave', label: 'Wave' },
              { value: 'blur', label: 'Focus' },
              { value: 'chroma', label: 'Prism' },
              { value: 'ink', label: 'Ink' },
            ]}
            onChange={(v) => {
              setVariant(v);
              setPlayKey((k) => k + 1);
            }}
          />
        </div>
        <div className="lg:col-span-3 space-y-1.5">
          <label htmlFor="kinetic-input" className="text-[12px] text-[#a4a4b0] block">
            Text
          </label>
          <input
            id="kinetic-input"
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[12.5px] text-white focus:outline-none focus:border-white/30"
          />
        </div>
        <div className="lg:col-span-3 grid grid-cols-2 gap-3">
          <SliderRow
            label="Speed"
            value={speed}
            min={0.4}
            max={2.2}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)}×`}
            onChange={setSpeed}
          />
          <SliderRow label="Amount" value={intensity} min={15} max={100} onChange={setIntensity} />
        </div>
        <div className="lg:col-span-2 flex justify-end">
          <button
            type="button"
            onClick={() =>
              onExport(makeKineticTypeExport(variant, { text, speed, intensity }, brandName))
            }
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
