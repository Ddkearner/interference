'use client';

import { Check, Code2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { makeMicroInteractionExport, type LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { SegmentedControl, SliderRow } from '@/components/ControlRow';

interface MicroInteractionsLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type MicroVariant = 'magnetic' | 'gooey' | 'hold' | 'sheen';

export function MicroInteractionsLab({ brandName, onExport }: MicroInteractionsLabProps) {
  const [variant, setVariant] = useState<MicroVariant>('magnetic');
  const [strength, setStrength] = useState(72);
  const [accent, setAccent] = useState('#f08a6c');

  // Magnetic button state
  const [mag, setMag] = useState({ x: 0, y: 0 });
  // Gooey toggle state
  const [gooeyOn, setGooeyOn] = useState(true);
  // Hold-to-confirm liquid fill state
  const [holdPct, setHoldPct] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  // Sheen card angle state
  const [sheenAngle, setSheenAngle] = useState(120);

  const startHold = () => {
    setConfirmed(false);
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1150);
      setHoldPct(p);
      if (p < 1) {
        holdTimerRef.current = requestAnimationFrame(tick);
      } else {
        setConfirmed(true);
      }
    };
    holdTimerRef.current = requestAnimationFrame(tick);
  };

  const stopHold = () => {
    if (holdTimerRef.current !== null) cancelAnimationFrame(holdTimerRef.current);
    holdTimerRef.current = null;
    if (holdPct < 1) setHoldPct(0);
  };

  return (
    <div className="space-y-5">
      {/* Live tactile playground */}
      <div className="relative w-full h-[430px] sm:h-[470px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0a0a0e] flex flex-col items-center justify-center p-8">
        {variant === 'magnetic' && (
          <div className="flex flex-col items-center gap-6">
            <button
              type="button"
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const pull = (strength / 100) * 0.45;
                setMag({
                  x: (e.clientX - (r.left + r.width / 2)) * pull,
                  y: (e.clientY - (r.top + r.height / 2)) * pull,
                });
              }}
              onPointerLeave={() => setMag({ x: 0, y: 0 })}
              className="px-10 py-5 rounded-full text-[16px] font-semibold text-[#09090c] shadow-[0_20px_50px_rgba(0,0,0,0.45)] transition-transform duration-200 ease-out cursor-pointer"
              style={{
                background: accent,
                transform: `translate3d(${mag.x}px, ${mag.y}px, 0)`,
              }}
            >
              <span
                className="inline-block transition-transform duration-200 ease-out"
                style={{ transform: `translate3d(${mag.x * 0.35}px, ${mag.y * 0.35}px, 0)` }}
              >
                Hover near me
              </span>
            </button>
            <p className="text-[13px] text-[#7c7c88]">Pointer pulls button & inner label with spring parallax</p>
          </div>
        )}

        {variant === 'gooey' && (
          <div className="flex flex-col items-center gap-6">
            <svg className="absolute w-0 h-0" aria-hidden="true">
              <defs>
                <filter id="gooey-metaball">
                  <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
                  <feColorMatrix
                    in="blur"
                    mode="matrix"
                    values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                    result="goo"
                  />
                  <feComposite in="SourceGraphic" in2="goo" operator="atop" />
                </filter>
              </defs>
            </svg>

            <button
              type="button"
              role="switch"
              aria-checked={gooeyOn}
              onClick={() => setGooeyOn((v) => !v)}
              className="relative w-32 h-16 rounded-full bg-white/[0.08] border border-white/[0.1] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              aria-label="Toggle gooey metaball switch"
            >
              <div
                className="absolute inset-0 flex items-center"
                style={{ filter: 'url(#gooey-metaball)' }}
              >
                <span
                  className="absolute w-12 h-12 rounded-full transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                  style={{
                    backgroundColor: gooeyOn ? accent : '#94a3b8',
                    left: gooeyOn ? '72px' : '8px',
                  }}
                />
                <span
                  className="absolute w-10 h-10 rounded-full transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{
                    backgroundColor: gooeyOn ? accent : '#94a3b8',
                    left: gooeyOn ? '64px' : '16px',
                  }}
                />
              </div>
            </button>
            <p className="text-[13px] text-[#7c7c88]">Click to fuse & stretch the liquid metaball knob</p>
          </div>
        )}

        {variant === 'hold' && (
          <div className="flex flex-col items-center gap-6">
            <button
              type="button"
              onPointerDown={startHold}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onClick={() => {
                if (confirmed) {
                  setConfirmed(false);
                  setHoldPct(0);
                }
              }}
              className="relative overflow-hidden w-64 h-16 rounded-full bg-white/[0.07] border border-white/[0.14] text-[15px] font-semibold text-white select-none cursor-pointer"
            >
              <span
                className="absolute inset-y-0 left-0 transition-none"
                style={{
                  width: `${holdPct * 100}%`,
                  background: `linear-gradient(90deg, ${accent}, #ffffff)`,
                }}
              />
              <span
                className={`relative z-10 flex items-center justify-center gap-2 transition-colors ${
                  holdPct > 0.55 ? 'text-[#09090c]' : 'text-white'
                }`}
              >
                {confirmed ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirmed</span>
                  </>
                ) : (
                  <span>Hold to confirm</span>
                )}
              </span>
            </button>
            <p className="text-[13px] text-[#7c7c88]">
              {confirmed ? 'Click to reset and test again' : 'Press and hold for 1.1s to fill'}
            </p>
          </div>
        )}

        {variant === 'sheen' && (
          <div
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const dx = e.clientX - (r.left + r.width / 2);
              const dy = e.clientY - (r.top + r.height / 2);
              setSheenAngle(Math.round((Math.atan2(dy, dx) * 180) / Math.PI) + 90);
            }}
            className="relative w-full max-w-[380px] p-[1.5px] rounded-2xl cursor-crosshair"
            style={{
              background: `conic-gradient(from ${sheenAngle}deg, transparent 0deg, ${accent} 65deg, #c084fc 120deg, #38bdf8 175deg, transparent 245deg)`,
            }}
          >
            <div className="rounded-[15px] bg-[#111117] p-7 space-y-3">
              <div className="text-[12px] text-[#8e8e9b]">{brandName || 'Deepak'} · Card Sheen</div>
              <h3 className="font-display text-[24px] font-bold tracking-tight text-white">
                Iridescent Edge
              </h3>
              <p className="text-[13.5px] text-[#a4a4b0] leading-relaxed">
                Move your pointer around the card to orbit prismatic light smoothly along the 1px border hairline.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Slim control bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end p-5 rounded-2xl bg-[#111116] border border-white/[0.07]">
        <div className="lg:col-span-5">
          <SegmentedControl<MicroVariant>
            label="Interaction"
            value={variant}
            options={[
              { value: 'magnetic', label: 'Magnetic' },
              { value: 'gooey', label: 'Gooey' },
              { value: 'hold', label: 'Hold fill' },
              { value: 'sheen', label: 'Sheen' },
            ]}
            onChange={setVariant}
          />
        </div>
        <div className="lg:col-span-3">
          <SliderRow label="Strength" value={strength} min={20} max={100} onChange={setStrength} />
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
            onClick={() =>
              onExport(makeMicroInteractionExport(variant, { strength, accent }, brandName))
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
