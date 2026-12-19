export type LibraryCategory =
  | 'liquid-glass'
  | 'kinetic-type'
  | 'micro-interactions'
  | 'state-morphs'
  | 'ambient-backdrops'
  | 'camera-optics'
  | 'tactile-controls'
  | 'optical-type'
  | 'indian-kala'
  | 'dynamic-island'
  | 'sheet-drawer'
  | 'progressive-edge'
  | 'motion-smear';

export interface LibraryExportSpec {
  id: string;
  category: LibraryCategory;
  title: string;
  subtitle: string;
  brandName: string;
  settings: Record<string, string | number | boolean>;
  htmlCode: string;
  reactCode: string;
}

export function buildLibraryAiPrompt(spec: LibraryExportSpec, target: 'react' | 'html'): string {
  const filename =
    target === 'react'
      ? `components/${spec.id.replace(/[^a-zA-Z0-9]/g, '')}.tsx`
      : `${spec.id}.html`;
  const lang = target === 'react' ? 'tsx' : 'html';
  const code = target === 'react' ? spec.reactCode : spec.htmlCode;
  const settingsList = Object.entries(spec.settings)
    .map(([k, v]) => `- ${k}: \`${v}\``)
    .join('\n');

  return `Please add the **${spec.title}** effect (from Interference by ${spec.brandName || 'Deepak'}) to my project.

### Overview
${spec.subtitle}

### Tuned Settings
${settingsList}

### Integration Steps
1. Save the standalone code below to \`${filename}\`.
2. Mount it where you want the effect to appear and replace placeholder labels, images, or colors with your own.
3. Respect \`prefers-reduced-motion\` by reducing or skipping continuous animations when enabled.
4. Zero external dependencies required${target === 'react' ? ' (standard React hooks only)' : ''}.

### Complete Single-File Code
\`\`\`${lang}
${code}
\`\`\`
`;
}

export function makeLiquidGlassExport(
  variant: 'pill' | 'nav' | 'cursor',
  settings: { refraction: number; blur: number; size: number; chromatic: number },
  brandName: string
): LibraryExportSpec {
  const titleMap = {
    pill: 'Liquid Glass Refraction Pill',
    nav: 'Floating Glass Navigation Bar',
    cursor: 'Magnifying Cursor Lens',
  };
  const w = variant === 'nav' ? Math.round(settings.size * 1.95) : settings.size;
  const h = variant === 'nav' ? 58 : variant === 'pill' ? Math.round(settings.size * 0.44) : settings.size;
  const freq = variant === 'cursor' ? '0.011' : '0.016';

  const reactCode = `'use client';

// ${titleMap[variant]} — Interference by ${brandName || 'Deepak'}
import { useState } from 'react';

export function LiquidGlass({ children }: { children?: React.ReactNode }) {
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const filterId = 'liquid-refract-${variant}';

  return (
    <div
      className="relative w-full h-[460px] rounded-2xl overflow-hidden bg-[#0c0c12] select-none cursor-none"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setPos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
      }}
    >
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <defs>
          <filter id={filterId} x="-25%" y="-25%" width="150%" height="150%">
            <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="7" result="noise" />
            <feGaussianBlur in="noise" stdDeviation="2.6" result="soft" />
            <feDisplacementMap in="SourceGraphic" in2="soft" scale="${settings.refraction}" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {children ?? (
        <div className="absolute inset-0 bg-gradient-to-br from-sky-500/40 via-fuchsia-500/35 to-amber-400/35 p-12 text-white flex flex-col justify-center">
          <h2 className="text-5xl font-bold tracking-tight">Light bends through interface.</h2>
          <p className="mt-4 max-w-md text-white/75">Move your pointer across this surface to refract content underneath.</p>
        </div>
      )}

      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center border border-white/40"
        style={{
          left: pos.x + '%',
          top: pos.y + '%',
          width: ${w},
          height: ${h},
          background: 'linear-gradient(180deg, rgba(255,255,255,0.2), rgba(255,255,255,0.05))',
          backdropFilter: 'blur(${settings.blur}px) saturate(165%)',
          filter: 'url(#' + filterId + ')',
          boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.7), inset ${Math.round(settings.chromatic * 0.06)}px 0 ${Math.round(settings.chromatic * 0.14)}px rgba(56,189,248,0.4), inset -${Math.round(settings.chromatic * 0.06)}px 0 ${Math.round(settings.chromatic * 0.14)}px rgba(251,146,60,0.4), 0 24px 60px rgba(0,0,0,0.45)',
        }}
      >
        ${variant === 'nav' ? `<div className="flex gap-6 text-sm font-medium text-white"><span>Studio</span><span>Work</span><span>About</span></div>` : variant === 'pill' ? `<span className="text-sm font-semibold text-white">Liquid Lens</span>` : ''}
      </div>
    </div>
  );
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${titleMap[variant]} — by ${brandName || 'Deepak'}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;display:grid;place-items:center;background:#09090c;font-family:system-ui,sans-serif;color:#fff;padding:24px}
  .stage{position:relative;width:min(940px,100%);height:480px;border-radius:20px;overflow:hidden;cursor:none;background:radial-gradient(circle at 20% 20%,rgba(56,189,248,.5),transparent 48%),radial-gradient(circle at 80% 72%,rgba(236,72,153,.45),transparent 50%),#0d0e14;padding:56px;display:flex;flex-direction:column;justify-content:center}
  h1{font-size:clamp(2.5rem,6vw,4.5rem);letter-spacing:-.03em;line-height:1}
  p{max-width:440px;margin-top:16px;color:rgba(255,255,255,.78);line-height:1.6}
  .lens{position:fixed;pointer-events:none;transform:translate(-50%,-50%);width:${w}px;height:${h}px;border-radius:999px;display:flex;align-items:center;justify-content:center;gap:24px;font-size:13px;font-weight:600;background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,.06));border:1px solid rgba(255,255,255,.4);backdrop-filter:blur(${settings.blur}px) saturate(165%);filter:url(#refract);box-shadow:inset 0 1px 1px rgba(255,255,255,.7),0 24px 60px rgba(0,0,0,.45)}
</style></head><body>
  <svg width="0" height="0" style="position:absolute"><filter id="refract" x="-25%" y="-25%" width="150%" height="150%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="7" result="n"/><feGaussianBlur in="n" stdDeviation="2.6" result="s"/><feDisplacementMap in="SourceGraphic" in2="s" scale="${settings.refraction}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
  <div class="stage"><h1>Light bends<br/>through interface.</h1><p>Move your cursor to refract live typography and gradients underneath.</p></div>
  <div class="lens" id="lens">${variant === 'nav' ? '<span>Studio</span><span>Work</span><span>About</span>' : variant === 'pill' ? 'Liquid Lens' : ''}</div>
  <script>const l=document.getElementById('lens');addEventListener('pointermove',e=>{l.style.left=e.clientX+'px';l.style.top=e.clientY+'px'});</script>
</body></html>`;

  return {
    id: `liquid-glass-${variant}`,
    category: 'liquid-glass',
    title: titleMap[variant],
    subtitle: 'Real SVG feDisplacementMap lens refracting content behind it.',
    brandName,
    settings,
    htmlCode,
    reactCode,
  };
}

export function makeKineticTypeExport(
  variant: 'wave' | 'blur' | 'chroma' | 'ink',
  settings: { text: string; speed: number; intensity: number },
  brandName: string
): LibraryExportSpec {
  const titleMap = {
    wave: 'Variable Wave Stagger Type',
    blur: 'Blur-to-Crisp Unmask Reveal',
    chroma: 'Chromatic Letter Split',
    ink: 'Fluid Ink-Draw Outline',
  };
  const safeText = settings.text || 'Interference';
  const durMs = Math.round(700 / Math.max(settings.speed, 0.35));

  const reactCode = `'use client';

// ${titleMap[variant]} — Interference by ${brandName || 'Deepak'}
import { useEffect, useState } from 'react';

export function KineticType({ text = ${JSON.stringify(safeText)} }: { text?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(id); }, [text]);

  if (${variant === 'ink' ? 'true' : 'false'}) {
    return (
      <svg viewBox="0 0 920 180" className="w-full max-w-3xl h-auto overflow-visible">
        <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" fill={on ? '#f5f5f7' : 'transparent'} stroke="#f5f5f7" strokeWidth="2"
          style={{ fontSize: 108, fontWeight: 700, strokeDasharray: 1200, strokeDashoffset: on ? 0 : 1200, transition: 'stroke-dashoffset ${durMs * 2}ms cubic-bezier(0.16,1,0.3,1), fill ${durMs}ms ease ${durMs}ms' }}>
          {text}
        </text>
      </svg>
    );
  }

  return (
    <div className="inline-flex flex-wrap justify-center font-bold tracking-tight text-5xl sm:text-7xl text-white">
      {Array.from(text).map((ch, i) => (
        <span key={i} className="inline-block" style={{
          transition: 'all ${durMs}ms cubic-bezier(0.16,1,0.3,1) ' + (i * 38) + 'ms',
          opacity: on ? 1 : 0,
          transform: on ? 'translateY(0)' : 'translateY(${Math.round(settings.intensity * 0.45)}px)',
          filter: on ? 'blur(0)' : 'blur(${variant === 'wave' ? 0 : Math.round(settings.intensity * 0.25)}px)',
          textShadow: ${variant === 'chroma' ? `on ? '0 0 0 transparent' : '-${Math.round(settings.intensity * 0.16)}px 0 #22d3ee, ${Math.round(settings.intensity * 0.16)}px 0 #fb923c'` : `'none'`},
        }}>{ch === ' ' ? '\\u00A0' : ch}</span>
      ))}
    </div>
  );
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${titleMap[variant]} — by ${brandName || 'Deepak'}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;display:flex;flex-direction:column;gap:28px;align-items:center;justify-content:center;background:#09090c;color:#f5f5f7;font-family:system-ui,sans-serif}
  .word{font-size:clamp(2.8rem,8vw,5.5rem);font-weight:700;letter-spacing:-.03em;display:flex}
  .ch{display:inline-block;opacity:0;transform:translateY(${Math.round(settings.intensity * 0.45)}px);filter:blur(${variant === 'wave' ? 0 : Math.round(settings.intensity * 0.25)}px);text-shadow:${variant === 'chroma' ? `-${Math.round(settings.intensity * 0.16)}px 0 #22d3ee,${Math.round(settings.intensity * 0.16)}px 0 #fb923c` : 'none'};transition:all ${durMs}ms cubic-bezier(.16,1,.3,1)}
  .show .ch{opacity:1;transform:translateY(0);filter:blur(0);text-shadow:none}
  button{padding:10px 20px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;cursor:pointer;font-weight:600}
  svg text{font-size:108px;font-weight:700;stroke:#f5f5f7;stroke-width:2;fill:transparent;stroke-dasharray:1200;stroke-dashoffset:1200;transition:stroke-dashoffset ${durMs * 2}ms cubic-bezier(.16,1,.3,1),fill ${durMs}ms ease ${durMs}ms}
  .show svg text{stroke-dashoffset:0;fill:#f5f5f7}
</style></head><body>
  ${variant === 'ink' ? `<svg viewBox="0 0 920 180" width="760"><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle">${safeText}</text></svg>` : `<div class="word" id="word"></div>`}
  <button id="replay">Replay</button>
  <script>
    const w=document.getElementById('word');
    if(w){${JSON.stringify(Array.from(safeText))}.forEach((ch,i)=>{const s=document.createElement('span');s.className='ch';s.style.transitionDelay=(i*38)+'ms';s.textContent=ch===' '?'\\u00A0':ch;w.appendChild(s);});}
    const run=()=>{document.body.classList.remove('show');requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.add('show')))};
    document.getElementById('replay').onclick=run;run();
  </script>
</body></html>`;

  return {
    id: `kinetic-type-${variant}`,
    category: 'kinetic-type',
    title: titleMap[variant],
    subtitle: 'Staggered letter wave, optical focus pull, RGB split, or fluid ink outline.',
    brandName,
    settings,
    htmlCode,
    reactCode,
  };
}

export function makeMicroInteractionExport(
  variant: 'magnetic' | 'gooey' | 'hold' | 'sheen',
  settings: { strength: number; accent: string },
  brandName: string
): LibraryExportSpec {
  const titleMap = {
    magnetic: 'Magnetic Spring Button',
    gooey: 'Gooey Metaball Toggle',
    hold: 'Hold-to-Confirm Liquid Fill',
    sheen: 'Iridescent Border Sheen Card',
  };
  const pull = ((settings.strength / 100) * 0.45).toFixed(2);

  const reactSnippets: Record<typeof variant, string> = {
    magnetic: `'use client';
// Magnetic Spring Button — Interference by ${brandName || 'Deepak'}
import { useState } from 'react';
export function MagneticButton({ label = 'Hover near me' }: { label?: string }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  return (
    <button
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setPos({ x: (e.clientX - (r.left + r.width / 2)) * ${pull}, y: (e.clientY - (r.top + r.height / 2)) * ${pull} }); }}
      onPointerLeave={() => setPos({ x: 0, y: 0 })}
      className="px-8 py-4 rounded-full font-semibold text-[#09090c] transition-transform duration-200 ease-out"
      style={{ background: '${settings.accent}', transform: \`translate3d(\${pos.x}px, \${pos.y}px, 0)\` }}
    >{label}</button>
  );
}`,
    gooey: `'use client';
// Gooey Metaball Toggle — Interference by ${brandName || 'Deepak'}
import { useState } from 'react';
export function GooeyToggle() {
  const [on, setOn] = useState(true);
  return (
    <>
      <svg className="absolute w-0 h-0"><defs><filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="8" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></defs></svg>
      <button role="switch" aria-checked={on} onClick={() => setOn(v => !v)} className="relative w-32 h-16 rounded-full bg-white/10">
        <div className="absolute inset-0 flex items-center" style={{ filter: 'url(#goo)' }}>
          <span className="absolute w-12 h-12 rounded-full transition-all duration-500" style={{ background: on ? '${settings.accent}' : '#94a3b8', left: on ? 72 : 8 }} />
          <span className="absolute w-10 h-10 rounded-full transition-all duration-700" style={{ background: on ? '${settings.accent}' : '#94a3b8', left: on ? 64 : 16 }} />
        </div>
      </button>
    </>
  );
}`,
    hold: `'use client';
// Hold-to-Confirm Liquid Fill — Interference by ${brandName || 'Deepak'}
import { useRef, useState } from 'react';
export function HoldToConfirm({ onConfirm }: { onConfirm?: () => void }) {
  const [pct, setPct] = useState(0);
  const raf = useRef<number | null>(null);
  const start = () => { const t0 = performance.now(); const tick = (n: number) => { const p = Math.min(1, (n - t0) / 1150); setPct(p); if (p < 1) raf.current = requestAnimationFrame(tick); else onConfirm?.(); }; raf.current = requestAnimationFrame(tick); };
  const stop = () => { if (raf.current) cancelAnimationFrame(raf.current); if (pct < 1) setPct(0); };
  return (
    <button onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} className="relative overflow-hidden w-64 h-16 rounded-full bg-white/10 border border-white/15 font-semibold text-white">
      <span className="absolute inset-y-0 left-0" style={{ width: pct * 100 + '%', background: 'linear-gradient(90deg, ${settings.accent}, #fff)' }} />
      <span className="relative z-10">{pct >= 1 ? 'Confirmed' : 'Hold to confirm'}</span>
    </button>
  );
}`,
    sheen: `'use client';
// Iridescent Border Sheen Card — Interference by ${brandName || 'Deepak'}
import { useState } from 'react';
export function SheenCard({ title = 'Iridescent Edge', children }: { title?: string; children?: React.ReactNode }) {
  const [ang, setAng] = useState(120);
  return (
    <div onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAng(Math.round(Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI) + 90); }}
      className="p-[1.5px] rounded-2xl max-w-sm" style={{ background: \`conic-gradient(from \${ang}deg, transparent, ${settings.accent} 65deg, #c084fc 120deg, #38bdf8 175deg, transparent 245deg)\` }}>
      <div className="rounded-[15px] bg-[#111117] p-6 text-white"><h3 className="text-xl font-bold">{title}</h3>{children}</div>
    </div>
  );
}`,
  };

  const htmlSnippets: Record<typeof variant, string> = {
    magnetic: `<button id="btn" style="padding:16px 32px;border-radius:999px;border:none;background:${settings.accent};color:#09090c;font-weight:700;cursor:pointer;transition:transform 180ms cubic-bezier(.16,1,.3,1)">Hover near me</button><script>const b=document.getElementById('btn');b.onpointermove=e=>{const r=b.getBoundingClientRect();b.style.transform=\`translate3d(\${(e.clientX-r.left-r.width/2)*${pull}}px,\${(e.clientY-r.top-r.height/2)*${pull}}px,0)\`};b.onpointerleave=()=>b.style.transform='translate3d(0,0,0)';</script>`,
    gooey: `<svg width="0" height="0" style="position:absolute"><filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="8" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></svg><button id="t" style="position:relative;width:128px;height:64px;border-radius:999px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.08);cursor:pointer"><div style="position:absolute;inset:0;filter:url(#goo)"><span id="a" style="position:absolute;top:8px;left:72px;width:48px;height:48px;border-radius:999px;background:${settings.accent};transition:left .5s cubic-bezier(.34,1.56,.64,1)"></span><span id="b" style="position:absolute;top:12px;left:64px;width:40px;height:40px;border-radius:999px;background:${settings.accent};transition:left .7s cubic-bezier(.16,1,.3,1)"></span></div></button><script>let on=true;t.onclick=()=>{on=!on;a.style.left=on?'72px':'8px';b.style.left=on?'64px':'16px';a.style.background=b.style.background=on?'${settings.accent}':'#94a3b8';};</script>`,
    hold: `<button id="h" style="position:relative;overflow:hidden;width:256px;height:64px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font-weight:700;cursor:pointer"><span id="f" style="position:absolute;inset:0 auto 0 0;width:0%;background:linear-gradient(90deg,${settings.accent},#fff)"></span><span id="l" style="position:relative;z-index:2">Hold to confirm</span></button><script>let raf;h.onpointerdown=()=>{const t0=performance.now();const tick=n=>{const p=Math.min(1,(n-t0)/1150);f.style.width=p*100+'%';l.textContent=p>=1?'Confirmed':'Hold to confirm';if(p<1)raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)};h.onpointerup=h.onpointerleave=()=>{cancelAnimationFrame(raf);if(parseFloat(f.style.width)<100)f.style.width='0%';};</script>`,
    sheen: `<div id="c" style="padding:1.5px;border-radius:16px;width:360px;background:conic-gradient(from 120deg,transparent,${settings.accent} 65deg,#c084fc 120deg,#38bdf8 175deg,transparent 245deg)"><div style="border-radius:15px;background:#111117;padding:28px;color:#fff"><h3 style="margin:0 0 8px">Iridescent Edge</h3><p style="margin:0;color:#a4a4b0">Orbit your cursor to spin the prism border.</p></div></div><script>c.onpointermove=e=>{const r=c.getBoundingClientRect();const a=Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI+90;c.style.background=\`conic-gradient(from \${a}deg,transparent,${settings.accent} 65deg,#c084fc 120deg,#38bdf8 175deg,transparent 245deg)\`};</script>`,
  };

  const htmlCode = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>${titleMap[variant]} — by ${brandName || 'Deepak'}</title><style>body{min-height:100vh;margin:0;display:grid;place-items:center;background:#09090c;font-family:system-ui,sans-serif}</style></head><body>${htmlSnippets[variant]}</body></html>`;

  return {
    id: `micro-${variant}`,
    category: 'micro-interactions',
    title: titleMap[variant],
    subtitle: 'Tactile spring physics, SVG metaball fusion, liquid hold fill, or iridescent border sheen.',
    brandName,
    settings,
    htmlCode,
    reactCode: reactSnippets[variant],
  };
}

export function makeStateMorphExport(
  variant: 'morph' | 'dither' | 'curtain' | 'shimmer',
  settings: { speed: number; accent: string },
  brandName: string
): LibraryExportSpec {
  const titleMap = {
    morph: 'Shared-Element Morph Modal',
    dither: 'Pixel Dither Dissolve',
    curtain: 'Fluid Page-Wipe Curtain',
    shimmer: 'AI Shimmer-to-Sharp Reveal',
  };
  const dur = Math.round(700 / Math.max(settings.speed, 0.35));

  const reactCode =
    variant === 'dither'
      ? `'use client';
// Pixel Dither Dissolve — Interference by ${brandName || 'Deepak'}
import { useEffect, useRef, useState } from 'react';
export function DitherDissolve() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d')!; const { width: w, height: h } = c;
    const cell = 12, cols = Math.ceil(w/cell), rows = Math.ceil(h/cell);
    const b = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
    const t0 = performance.now(); let raf = 0;
    const draw = (now: number) => {
      const k = Math.min(1, (now - t0) / ${dur}); const p = on ? k : 1 - k;
      ctx.fillStyle = '#14141c'; ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
        if (p * 1.65 - (col/cols)*0.45 - (r/rows)*0.15 > (b[r%4][col%4]+0.5)/16) {
          ctx.fillStyle = '${settings.accent}'; ctx.fillRect(col*cell, r*cell, cell, cell);
        }
      }
      if (k < 1) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, [on]);
  return <div className="relative"><canvas ref={ref} width={800} height={400} className="w-full rounded-2xl"/><button onClick={()=>setOn(v=>!v)} className="mt-3 px-4 py-2 rounded-full bg-white text-black font-semibold">Toggle dissolve</button></div>;
}`
      : `'use client';
// ${titleMap[variant]} — Interference by ${brandName || 'Deepak'}
import { useState } from 'react';
export function StateMorphTransition() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative h-80 w-full rounded-2xl overflow-hidden bg-[#121218] border border-white/10 p-6 flex items-end justify-center">
      <div className="absolute inset-0 transition-all ease-out" style={{
        background: 'linear-gradient(135deg, ${settings.accent}, #0ea5e9)',
        transitionDuration: '${dur}ms',
        clipPath: ${variant === 'curtain' ? `open ? 'circle(150% at 50% 100%)' : 'circle(0% at 50% 100%)'` : `'none'`},
        filter: ${variant === 'shimmer' ? `open ? 'blur(0px)' : 'blur(24px)'` : `'none'`},
        opacity: ${variant === 'shimmer' ? `open ? 1 : 0.35` : `1`},
        transform: ${variant === 'morph' ? `open ? 'scale(1)' : 'scale(0.86)'` : `'none'`},
      }} />
      <button onClick={() => setOpen(o => !o)} className="relative z-10 px-5 py-2.5 rounded-full bg-white text-[#09090c] font-semibold text-sm">{open ? 'Reset' : 'Trigger'}</button>
    </div>
  );
}`;

  const htmlCode = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>${titleMap[variant]} — by ${brandName || 'Deepak'}</title>
<style>body{min-height:100vh;margin:0;display:grid;place-items:center;background:#09090c;font-family:system-ui,sans-serif}.box{position:relative;width:min(680px,92vw);height:360px;border-radius:20px;overflow:hidden;background:#14141c;display:grid;place-items:center}.fx{position:absolute;inset:0;background:linear-gradient(135deg,${settings.accent},#0ea5e9);clip-path:${variant === 'curtain' ? 'circle(0% at 50% 100%)' : 'none'};filter:${variant === 'shimmer' ? 'blur(24px)' : 'none'};opacity:${variant === 'shimmer' ? '0.35' : '1'};transition:all ${dur}ms cubic-bezier(.16,1,.3,1)}.on .fx{clip-path:circle(150% at 50% 100%);filter:blur(0);opacity:1}button{position:relative;z-index:2;padding:12px 24px;border-radius:999px;border:none;background:#fff;color:#09090c;font-weight:700;cursor:pointer}</style></head>
<body><div class="box" id="box"><div class="fx"></div><button id="go">Trigger transition</button></div><script>go.onclick=()=>box.classList.toggle('on');</script></body></html>`;

  return {
    id: `state-morph-${variant}`,
    category: 'state-morphs',
    title: titleMap[variant],
    subtitle: 'Shared-element morphing, Bayer pixel dissolve, curved curtain wipe, and AI focus reveal.',
    brandName,
    settings,
    htmlCode,
    reactCode,
  };
}

export function makeAmbientBackdropExport(
  variant: 'mesh' | 'caustics' | 'grain' | 'spotlight',
  settings: { speed: number; grain: number; colorA: string; colorB: string },
  brandName: string
): LibraryExportSpec {
  const titleMap = {
    mesh: 'Optical Mesh Gradient',
    caustics: 'Water Caustics Light',
    grain: 'Calibrated Film Grain',
    spotlight: 'Cursor Aura Spotlight',
  };

  const drawBody =
    variant === 'caustics'
      ? `ctx.fillStyle='#06131f';ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='screen';for(let i=0;i<16;i++){const ph=t*1.1+i*0.75;const cx=w*(0.1+((i*37)%80)/100)+Math.sin(ph)*55;const cy=h*(0.15+((i*53)%70)/100)+Math.cos(ph*0.8)*42;const r=70+(i%4)*38;ctx.strokeStyle=i%2?'${settings.colorB}44':'${settings.colorA}55';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(cx,cy,r*1.35,r*0.72,Math.sin(ph*0.4)*0.8,0,Math.PI*2);ctx.stroke();}ctx.globalCompositeOperation='source-over';`
      : variant === 'spotlight'
        ? `const g=ctx.createRadialGradient(px,py,10,px,py,w*0.45);g.addColorStop(0,'${settings.colorA}bb');g.addColorStop(0.5,'${settings.colorB}55');g.addColorStop(1,'rgba(9,9,13,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);`
        : `const pts=[[w*(0.28+0.18*Math.sin(t)),h*(0.35+0.2*Math.cos(t*0.8)),'${settings.colorA}'],[w*(0.72+0.16*Math.cos(t*0.9)),h*(0.65+0.18*Math.sin(t*1.1)),'${settings.colorB}']];pts.forEach(([x,y,col])=>{const g=ctx.createRadialGradient(x,y,20,x,y,Math.max(w,h)*0.55);g.addColorStop(0,col+'bb');g.addColorStop(1,'rgba(9,9,13,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);});`;

  const reactCode = `'use client';
// ${titleMap[variant]} — Interference by ${brandName || 'Deepak'}
import { useEffect, useRef } from 'react';
export function AmbientBackdrop({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, t = 0, px = c.width / 2, py = c.height / 2, tx = px, ty = py;
    const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); tx = ((e.clientX - r.left)/r.width)*c.width; ty = ((e.clientY - r.top)/r.height)*c.height; };
    c.addEventListener('pointermove', move);
    const draw = () => {
      t += 0.012 * ${settings.speed.toFixed(2)};
      px += (tx - px) * 0.08; py += (ty - py) * 0.08;
      const { width: w, height: h } = c;
      ctx.fillStyle = '#09090d'; ctx.fillRect(0, 0, w, h);
      ${drawBody}
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointermove', move); };
  }, []);
  return <canvas ref={ref} width={960} height={540} className={\`w-full h-full object-cover \${className}\`} />;
}`;

  const htmlCode = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>${titleMap[variant]} — by ${brandName || 'Deepak'}</title><style>html,body,canvas{margin:0;width:100%;height:100%;display:block;background:#09090d;overflow:hidden}</style></head><body><canvas id="bg"></canvas><script>const c=bg,ctx=c.getContext('2d');const rs=()=>{c.width=innerWidth;c.height=innerHeight};rs();addEventListener('resize',rs);let t=0,px=c.width/2,py=c.height/2,tx=px,ty=py;addEventListener('pointermove',e=>{tx=e.clientX;ty=e.clientY});function draw(){t+=0.012*${settings.speed.toFixed(2)};px+=(tx-px)*0.08;py+=(ty-py)*0.08;const w=c.width,h=c.height;ctx.fillStyle='#09090d';ctx.fillRect(0,0,w,h);${drawBody}requestAnimationFrame(draw);}draw();</script></body></html>`;

  return {
    id: `ambient-${variant}`,
    category: 'ambient-backdrops',
    title: titleMap[variant],
    subtitle: 'Slow procedural optical mesh, shimmering water caustics, grain, and cursor aura.',
    brandName,
    settings,
    htmlCode,
    reactCode,
  };
}
