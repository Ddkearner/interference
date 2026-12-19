'use client';

import { Code2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { makeAmbientBackdropExport, type LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { SegmentedControl, SliderRow } from '@/components/ControlRow';

interface AmbientBackdropsLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type AmbientVariant = 'mesh' | 'caustics' | 'grain' | 'spotlight';

export function AmbientBackdropsLab({ brandName, onExport }: AmbientBackdropsLabProps) {
  const [variant, setVariant] = useState<AmbientVariant>('mesh');
  const [speed, setSpeed] = useState(1.0);
  const [grain, setGrain] = useState(32);
  const [colorA, setColorA] = useState('#3b82f6');
  const [colorB, setColorB] = useState('#ec4899');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;

    // Pre-build a crisp tileable film grain pattern
    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = 128;
    grainCanvas.height = 128;
    const gCtx = grainCanvas.getContext('2d')!;
    const gImg = gCtx.createImageData(128, 128);
    for (let i = 0; i < gImg.data.length; i += 4) {
      const v = Math.random() * 255;
      gImg.data[i] = v;
      gImg.data[i + 1] = v;
      gImg.data[i + 2] = v;
      gImg.data[i + 3] = 255;
    }
    gCtx.putImageData(gImg, 0, 0);
    const grainPattern = ctx.createPattern(grainCanvas, 'repeat');

    const render = () => {
      t += 0.012 * speed;
      const w = canvas.width;
      const h = canvas.height;
      const ptr = pointerRef.current;
      ptr.x += (ptr.tx - ptr.x) * 0.08;
      ptr.y += (ptr.ty - ptr.y) * 0.08;

      ctx.fillStyle = '#09090d';
      ctx.fillRect(0, 0, w, h);

      if (variant === 'mesh') {
        const blobs = [
          { x: w * (0.28 + 0.18 * Math.sin(t * 0.9)), y: h * (0.34 + 0.2 * Math.cos(t * 0.7)), c: colorA },
          { x: w * (0.74 + 0.15 * Math.cos(t * 0.8)), y: h * (0.64 + 0.18 * Math.sin(t * 1.1)), c: colorB },
          { x: w * (0.5 + 0.22 * Math.sin(t * 0.55 + 1.8)), y: h * (0.28 + 0.24 * Math.sin(t * 0.65)), c: '#fbbf24' },
        ];
        blobs.forEach((b, i) => {
          const rad = w * (i === 2 ? 0.36 : 0.52);
          const g = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, rad);
          g.addColorStop(0, `${b.c}b8`);
          g.addColorStop(1, 'rgba(9,9,13,0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        });
      } else if (variant === 'caustics') {
        ctx.fillStyle = '#06131f';
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 16; i++) {
          const phase = t * 1.1 + i * 0.75;
          const cx = w * (0.1 + ((i * 37) % 80) / 100) + Math.sin(phase) * 55;
          const cy = h * (0.15 + ((i * 53) % 70) / 100) + Math.cos(phase * 0.8) * 42;
          const r = 70 + (i % 4) * 38;
          ctx.strokeStyle = i % 2 === 0 ? `${colorA}55` : `${colorB}44`;
          ctx.lineWidth = 2.5 + (i % 3);
          ctx.beginPath();
          ctx.ellipse(cx, cy, r * 1.35, r * 0.72, Math.sin(phase * 0.4) * 0.8, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
      } else if (variant === 'grain') {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#121218');
        g.addColorStop(0.5, `${colorA}38`);
        g.addColorStop(1, `${colorB}2c`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else if (variant === 'spotlight') {
        const px = ptr.x * w;
        const py = ptr.y * h;
        const g1 = ctx.createRadialGradient(px, py, 10, px, py, w * 0.46);
        g1.addColorStop(0, `${colorA}bb`);
        g1.addColorStop(0.45, `${colorB}55`);
        g1.addColorStop(1, 'rgba(9,9,13,0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, w, h);
      }

      // Apply calibrated film grain overlay
      if (grain > 0 && grainPattern) {
        ctx.save();
        ctx.globalAlpha = (grain / 100) * (variant === 'grain' ? 0.34 : 0.14);
        ctx.globalCompositeOperation = 'overlay';
        const ox = Math.floor(Math.sin(t * 97) * 64);
        const oy = Math.floor(Math.cos(t * 73) * 64);
        ctx.translate(ox, oy);
        ctx.fillStyle = grainPattern;
        ctx.fillRect(-ox, -oy, w + 128, h + 128);
        ctx.restore();
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [variant, speed, grain, colorA, colorB]);

  return (
    <div className="space-y-5">
      <div
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          pointerRef.current.tx = (e.clientX - r.left) / r.width;
          pointerRef.current.ty = (e.clientY - r.top) / r.height;
        }}
        className="relative w-full h-[430px] sm:h-[470px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#09090d] cursor-crosshair"
      >
        <canvas ref={canvasRef} width={960} height={540} className="w-full h-full object-cover" />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
          <h2 className="font-display text-[36px] sm:text-[52px] font-bold tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.45)]">
            {variant === 'mesh'
              ? 'Optical Mesh'
              : variant === 'caustics'
                ? 'Water Caustics'
                : variant === 'grain'
                  ? 'Cinema Grain'
                  : 'Aura Spotlight'}
          </h2>
          <p className="text-[14px] text-white/75 mt-2">
            {variant === 'spotlight'
              ? 'Move your pointer across the canvas'
              : `Zero-dependency backdrop · by ${brandName || 'Deepak'}`}
          </p>
        </div>
      </div>

      {/* Slim control bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end p-5 rounded-2xl bg-[#111116] border border-white/[0.07]">
        <div className="lg:col-span-4">
          <SegmentedControl<AmbientVariant>
            label="Backdrop"
            value={variant}
            options={[
              { value: 'mesh', label: 'Mesh' },
              { value: 'caustics', label: 'Caustics' },
              { value: 'grain', label: 'Grain' },
              { value: 'spotlight', label: 'Aura' },
            ]}
            onChange={setVariant}
          />
        </div>
        <div className="lg:col-span-4 grid grid-cols-2 gap-3">
          <SliderRow
            label="Speed"
            value={speed}
            min={0.2}
            max={2.4}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)}×`}
            onChange={setSpeed}
          />
          <SliderRow label="Grain" value={grain} min={0} max={100} unit="%" onChange={setGrain} />
        </div>
        <div className="lg:col-span-2 flex items-center justify-center gap-3 pb-1">
          <input
            type="color"
            aria-label="Primary backdrop color"
            value={colorA}
            onChange={(e) => setColorA(e.target.value)}
            className="h-7 w-9 rounded border border-white/15 bg-transparent cursor-pointer p-0"
          />
          <input
            type="color"
            aria-label="Secondary backdrop color"
            value={colorB}
            onChange={(e) => setColorB(e.target.value)}
            className="h-7 w-9 rounded border border-white/15 bg-transparent cursor-pointer p-0"
          />
        </div>
        <div className="lg:col-span-2 flex justify-end">
          <button
            type="button"
            onClick={() =>
              onExport(
                makeAmbientBackdropExport(variant, { speed, grain, colorA, colorB }, brandName)
              )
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
