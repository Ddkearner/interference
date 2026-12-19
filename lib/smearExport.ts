import type { LibraryExportSpec } from './libraryCodeGenerator';
import type { SmearParams } from './smearPresets';

export function buildSmearExport(
  variantName: string,
  params: SmearParams,
  brandName: string
): LibraryExportSpec {
  const author = brandName || 'Deepak';
  const axisX = params.mechanism === 'drift-y' ? 0 : 1;
  const axisY =
    params.mechanism === 'drift-y' ? 1 : params.mechanism === 'diagonal' ? 0.72 : 0;

  const reactCode = `'use client';

// Motion-Smear & Focus Transition (${variantName}) — Interference by ${author}
// Wrap any route view, carousel slide, modal body, or tab panel to add true
// velocity-driven anisotropic SVG directional blur (no external deps).
import { useEffect, useId, useRef, useState } from 'react';

interface MotionSmearProps {
  /** Change this key to trigger a silky directional smear transition */
  activeKey: string | number;
  direction?: 1 | -1;
  durationMs?: number;
  blurAmount?: number;
  anisotropy?: number;
  travelPx?: number;
  zoomDepth?: number;
  stretch?: number;
  ghostCount?: number;
  children: React.ReactNode;
  className?: string;
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -9.2 * t);
}

export function MotionSmear({
  activeKey,
  direction = 1,
  durationMs = ${params.durationMs},
  blurAmount = ${params.blurAmount},
  anisotropy = ${params.anisotropy},
  travelPx = ${params.travelPx},
  zoomDepth = ${params.zoomDepth},
  stretch = ${params.stretch},
  ghostCount = ${params.ghostCount},
  children,
  className = '',
}: MotionSmearProps) {
  const filterId = 'smear-' + useId().replace(/:/g, '');
  const blurNodeRef = useRef<SVGFEGaussianBlurElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const prevKeyRef = useRef(activeKey);
  const [ghosts, setGhosts] = useState<Array<{ x: number; y: number; o: number }>>([]);

  useEffect(() => {
    if (prevKeyRef.current === activeKey) return;
    prevKeyRef.current = activeKey;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ax = ${axisX};
    const ay = ${axisY};
    const isoMix = 1 - anisotropy / 100;
    const t0 = performance.now();
    let raf = 0;
    let prevX = travelPx * direction * ax;
    let prevY = travelPx * direction * ay;

    const tick = (now: number) => {
      const u = Math.min(1, (now - t0) / durationMs);
      const p = easeOutExpo(u);
      const rem = 1 - p;

      const x = travelPx * direction * ax * rem;
      const y = travelPx * direction * ay * rem;
      const speedNorm = Math.min(1, Math.sin(Math.min(1, u * 1.15) * Math.PI) * 1.15 * Math.pow(rem + 0.12, 0.35));

      const bx = (blurAmount * speedNorm * Math.max(isoMix, Math.abs(ax))).toFixed(2);
      const by = (blurAmount * speedNorm * Math.max(isoMix, Math.abs(ay))).toFixed(2);
      blurNodeRef.current?.setAttribute('stdDeviation', \`\${bx} \${by}\`);

      const vx = x - prevX;
      const vy = y - prevY;
      prevX = x;
      prevY = y;

      const scaleBase = 1 - (zoomDepth / 100) * rem;
      const sx = scaleBase + (stretch / 100) * 0.06 * speedNorm * Math.abs(ax);
      const sy = scaleBase + (stretch / 100) * 0.06 * speedNorm * Math.abs(ay);

      if (contentRef.current) {
        contentRef.current.style.transform = \`translate3d(\${x.toFixed(1)}px, \${y.toFixed(1)}px, 0) scale(\${sx.toFixed(3)}, \${sy.toFixed(3)})\`;
        contentRef.current.style.opacity = (0.35 + p * 0.65).toFixed(3);
        contentRef.current.style.filter = speedNorm > 0.03 ? \`url(#\${filterId})\` : 'none';
      }

      if (ghostCount > 0 && speedNorm > 0.08) {
        setGhosts(
          Array.from({ length: ghostCount }, (_, i) => ({
            x: -vx * (i + 1) * 0.65,
            y: -vy * (i + 1) * 0.65,
            o: (0.28 / (i + 1)) * speedNorm,
          }))
        );
      } else {
        setGhosts([]);
      }

      if (u < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        if (contentRef.current) {
          contentRef.current.style.transform = 'none';
          contentRef.current.style.opacity = '1';
          contentRef.current.style.filter = 'none';
        }
        blurNodeRef.current?.setAttribute('stdDeviation', '0 0');
        setGhosts([]);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [activeKey, direction, durationMs, blurAmount, anisotropy, travelPx, zoomDepth, stretch, ghostCount, filterId]);

  return (
    <div className={\`relative \${className}\`}>
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={filterId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur ref={blurNodeRef} in="SourceGraphic" stdDeviation="0 0" />
          </filter>
        </defs>
      </svg>

      {ghosts.map((g, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            transform: \`translate3d(\${g.x.toFixed(1)}px, \${g.y.toFixed(1)}px, 0)\`,
            opacity: g.o,
            filter: \`url(#\${filterId})\`,
          }}
        >
          {children}
        </div>
      ))}

      <div ref={contentRef} className="relative">
        {children}
      </div>
    </div>
  );
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>${variantName} · Motion-Smear — by ${author}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;display:grid;place-items:center;background:#09090d;color:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'Inter',system-ui,sans-serif;padding:24px;overflow:hidden}
  .stage{width:min(680px,100%);display:flex;flex-direction:column;gap:20px;align-items:center}
  .card{width:100%;height:320px;border-radius:24px;display:flex;flex-direction:column;justify-content:flex-end;padding:36px;color:#fff;box-shadow:0 32px 80px rgba(0,0,0,.55);will-change:transform,filter,opacity}
  .controls{display:flex;gap:10px}
  button{padding:10px 22px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#fff;font-weight:600;cursor:pointer}
  button:hover{background:#fff;color:#09090c}
</style>
</head>
<body>
  <svg width="0" height="0" style="position:absolute">
    <filter id="smear" x="-35%" y="-35%" width="170%" height="170%">
      <feGaussianBlur id="gblur" in="SourceGraphic" stdDeviation="0 0" />
    </filter>
  </svg>
  <div class="stage">
    <div class="card" id="card" style="background:linear-gradient(135deg,#1d4ed8,#0ea5e9)">
      <div style="font-size:12px;opacity:.7;letter-spacing:.08em;text-transform:uppercase">120Hz Optical Smear</div>
      <h1 id="title" style="font-size:38px;letter-spacing:-.03em;margin-top:6px">Frame 01</h1>
    </div>
    <div class="controls">
      <button id="prev">← Prev</button>
      <button id="next">Next →</button>
    </div>
  </div>
  <script>
    const slides=[
      {t:'Frame 01',bg:'linear-gradient(135deg,#1d4ed8,#0ea5e9)'},
      {t:'Frame 02',bg:'linear-gradient(135deg,#be185d,#f08a6c)'},
      {t:'Frame 03',bg:'linear-gradient(135deg,#0f766e,#10b981)'},
      {t:'Frame 04',bg:'linear-gradient(135deg,#4338ca,#818cf8)'}
    ];
    let idx=0,raf=0;
    const ease=t=>t>=1?1:1-Math.pow(2,-9.2*t);
    function go(dir){
      cancelAnimationFrame(raf);
      idx=(idx+dir+slides.length)%slides.length;
      title.textContent=slides[idx].t;
      card.style.background=slides[idx].bg;
      const t0=performance.now(),dur=${params.durationMs},maxB=${params.blurAmount},travel=${params.travelPx};
      const ax=${axisX},ay=${axisY},iso=1-${params.anisotropy}/100;
      const tick=now=>{
        const u=Math.min(1,(now-t0)/dur),p=ease(u),rem=1-p;
        const speed=Math.min(1,Math.sin(Math.min(1,u*1.15)*Math.PI)*1.15*Math.pow(rem+0.12,0.35));
        gblur.setAttribute('stdDeviation',\`\${(maxB*speed*Math.max(iso,Math.abs(ax))).toFixed(2)} \${(maxB*speed*Math.max(iso,Math.abs(ay))).toFixed(2)}\`);
        card.style.transform=\`translate3d(\${(travel*dir*ax*rem).toFixed(1)}px,\${(travel*dir*ay*rem).toFixed(1)}px,0) scale(\${(1-${params.zoomDepth}/100*rem).toFixed(3)})\`;
        card.style.filter=speed>0.03?'url(#smear)':'none';
        card.style.opacity=(0.38+0.62*p).toFixed(3);
        if(u<1)raf=requestAnimationFrame(tick);
        else{card.style.transform='none';card.style.filter='none';card.style.opacity='1';gblur.setAttribute('stdDeviation','0 0');}
      };
      raf=requestAnimationFrame(tick);
    }
    prev.onclick=()=>go(-1);next.onclick=()=>go(1);
  </script>
</body>
</html>`;

  return {
    id: `motion-smear-${params.mechanism}`,
    category: 'motion-smear',
    title: `Motion-Smear — ${variantName}`,
    subtitle: 'True velocity-driven anisotropic SVG directional blur, shutter smear, zoom-focus pull, and soothing optical settle.',
    brandName: author,
    settings: {
      Mechanism: params.mechanism,
      Easing: params.easing,
      Duration: `${params.durationMs}ms`,
      BlurAmount: `${params.blurAmount}px`,
      Anisotropy: `${params.anisotropy}%`,
      ShutterGhosts: `${params.ghostCount}`,
      Travel: `${params.travelPx}px`,
      ZoomDepth: `${params.zoomDepth}%`,
      Stretch: `${params.stretch}%`,
      Chromatic: `${params.chromatic}%`,
      Bloom: `${params.bloom}%`,
    },
    htmlCode,
    reactCode,
  };
}
