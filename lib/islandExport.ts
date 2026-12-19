import type { IslandParams } from './islandPresets';
import type { LibraryExportSpec } from './libraryCodeGenerator';

function springToBezier(stiffness: number, damping: number): string {
  const ratio = damping / Math.max(1, 2 * Math.sqrt(stiffness));
  if (ratio < 0.72) return 'cubic-bezier(0.34, 1.48, 0.64, 1)';
  if (ratio < 0.88) return 'cubic-bezier(0.26, 1.18, 0.45, 1)';
  return 'cubic-bezier(0.16, 1, 0.3, 1)';
}

export function buildIslandExport(
  lookName: string,
  params: IslandParams,
  brandName: string
): LibraryExportSpec {
  const safeBrand = (brandName || 'Deepak').trim();
  const slug =
    lookName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dynamic-island';
  const bezier = springToBezier(params.stiffness, params.damping);
  const scale = params.size === 'compact' ? 0.88 : params.size === 'roomy' ? 1.12 : 1;
  const durMs = Math.round(Math.max(260, Math.min(680, 620 - params.stiffness * 0.65)));

  const reactCode = `'use client';

// ${lookName} — Dynamic Island & Adaptive Pill
// Created with Interference by ${safeBrand}
// Zero external dependencies. Drop directly into any React / Next.js header.

import { useEffect, useState } from 'react';

export type IslandState = 'idle' | 'upload' | 'timer' | 'success' | 'error' | 'call';

const DIMS: Record<IslandState, { w: number; h: number; r: number }> = {
  idle: { w: ${Math.round(138 * scale)}, h: ${Math.round(38 * scale)}, r: 999 },
  upload: { w: ${Math.round(274 * scale)}, h: ${Math.round(48 * scale)}, r: 999 },
  timer: { w: ${Math.round(220 * scale)}, h: ${Math.round(44 * scale)}, r: 999 },
  success: { w: ${Math.round(230 * scale)}, h: ${Math.round(46 * scale)}, r: 999 },
  error: { w: ${Math.round(256 * scale)}, h: ${Math.round(48 * scale)}, r: 999 },
  call: { w: ${Math.round(344 * scale)}, h: ${Math.round(88 * scale)}, r: 30 },
};

export function DynamicIsland({ initialState = 'idle' }: { initialState?: IslandState }) {
  const [state, setState] = useState<IslandState>(initialState);
  const [progress, setProgress] = useState(42);
  const [secs, setSecs] = useState(252);

  useEffect(() => {
    if (state === 'upload') {
      const id = setInterval(() => setProgress((p) => (p >= 100 ? (setState('success'), 100) : p + 4)), 140);
      return () => clearInterval(id);
    }
    if (state === 'timer') {
      const id = setInterval(() => setSecs((s) => s + 1), 1000);
      return () => clearInterval(id);
    }
  }, [state]);

  const dim = DIMS[state];
  const isSplit = ${params.gooSplit ? "(state === 'timer' || state === 'upload')" : 'false'};
  const timeText = \`\${String(Math.floor(secs / 60)).padStart(2, '0')}:\${String(secs % 60).padStart(2, '0')}\`;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative flex items-center justify-center">
        ${params.gooSplit ? `<svg className="absolute w-0 h-0" aria-hidden="true"><defs><filter id="island-goo"><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"/></filter></defs></svg>` : ''}
        <div
          className="relative flex items-center justify-between px-4 overflow-hidden select-none"
          style={{
            width: dim.w,
            height: dim.h,
            borderRadius: dim.r,
            background: '${params.surface === 'glass' ? `${params.pillColor}cc` : params.pillColor}',
            color: '${params.inkColor}',
            backdropFilter: '${params.surface === 'glass' ? 'blur(18px) saturate(165%)' : 'none'}',
            border: '1px solid rgba(255,255,255,${(params.rimStrength / 100).toFixed(2)})',
            boxShadow: '0 22px 50px rgba(0,0,0,${((params.shadowStrength / 100) * 0.58).toFixed(2)})',
            transition: 'width ${durMs}ms ${bezier}, height ${durMs}ms ${bezier}, border-radius ${durMs}ms ${bezier}',
          }}
        >
          {state === 'idle' && (
            <div className="w-full flex items-center justify-center gap-2 text-xs font-medium">
              <span className="w-2 h-2 rounded-full" style={{ background: '${params.accentColor}' }} />
              <span>${params.idleLabel}</span>
            </div>
          )}
          {state === 'upload' && (
            <div className="w-full flex items-center gap-3 text-xs font-medium">
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: '${params.accentColor}' }} />
              <span className="truncate flex-1">${params.uploadLabel}</span>
              <span className="font-mono tabular-nums opacity-80">{progress}%</span>
            </div>
          )}
          {state === 'timer' && (
            <div className="w-full flex items-center justify-between text-xs font-medium">
              <span>Focus</span>
              <span className="font-mono tabular-nums font-semibold" style={{ color: '${params.accentColor}' }}>{timeText}</span>
            </div>
          )}
          {state === 'success' && (
            <div className="w-full flex items-center justify-center gap-2 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>${params.successLabel}</span>
            </div>
          )}
          {state === 'error' && (
            <div className="w-full flex items-center justify-between gap-2 text-xs font-medium">
              <span className="text-rose-400">${params.errorLabel}</span>
              <button onClick={() => { setProgress(10); setState('upload'); }} className="underline text-[11px]">Retry</button>
            </div>
          )}
          {state === 'call' && (
            <div className="w-full flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold leading-tight">${params.callLabel}</div>
                <div className="text-[11px] opacity-65 mt-0.5">Live session · 04:12</div>
              </div>
              <button onClick={() => setState('idle')} className="px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-500 text-white">End</button>
            </div>
          )}
        </div>

        {/* Optional detached satellite bubble */}
        <div
          className="rounded-full flex items-center justify-center overflow-hidden"
          style={{
            width: isSplit ? dim.h : 0,
            height: dim.h,
            marginLeft: isSplit ? ${params.splitGap} : 0,
            opacity: isSplit ? 1 : 0,
            background: '${params.surface === 'glass' ? `${params.pillColor}cc` : params.pillColor}',
            border: isSplit ? '1px solid rgba(255,255,255,${(params.rimStrength / 100).toFixed(2)})' : '0px solid transparent',
            transition: 'all ${durMs}ms ${bezier}',
          }}
        >
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: '${params.accentColor}' }} />
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {(['idle', 'upload', 'timer', 'success', 'error', 'call'] as IslandState[]).map((s) => (
          <button key={s} onClick={() => setState(s)} className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/20 text-white capitalize">
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${lookName} — Interference by ${safeBrand}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;display:flex;flex-direction:column;gap:28px;align-items:center;justify-content:center;background:${params.surface === 'light' ? '#e7e7e2' : '#09090d'};font-family:system-ui,-apple-system,sans-serif;padding:24px}
  .row{display:flex;align-items:center;justify-content:center}
  .pill{display:flex;align-items:center;justify-content:space-between;padding:0 18px;overflow:hidden;color:${params.inkColor};background:${params.pillColor};border:1px solid rgba(255,255,255,${(params.rimStrength / 100).toFixed(2)});box-shadow:0 22px 50px rgba(0,0,0,${((params.shadowStrength / 100) * 0.58).toFixed(2)});transition:width ${durMs}ms ${bezier},height ${durMs}ms ${bezier},border-radius ${durMs}ms ${bezier}}
  .sat{border-radius:999px;background:${params.pillColor};border:1px solid rgba(255,255,255,${(params.rimStrength / 100).toFixed(2)});display:grid;place-items:center;overflow:hidden;transition:all ${durMs}ms ${bezier}}
  .dot{width:8px;height:8px;border-radius:50%;background:${params.accentColor}}
  .controls{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
  button{padding:7px 14px;border-radius:999px;border:1px solid rgba(128,128,128,.25);background:rgba(128,128,128,.12);color:${params.surface === 'light' ? '#141418' : '#f5f5f7'};font-size:12px;font-weight:600;cursor:pointer}
</style>
</head>
<body>
<div class="row">
  <div class="pill" id="pill"></div>
  <div class="sat" id="sat" style="width:0;height:38px;margin-left:0;opacity:0"><span class="dot"></span></div>
</div>
<div class="controls">
  <button onclick="set('idle')">Idle</button>
  <button onclick="set('upload')">Upload</button>
  <button onclick="set('timer')">Timer</button>
  <button onclick="set('success')">Success</button>
  <button onclick="set('error')">Error</button>
  <button onclick="set('call')">Expanded</button>
</div>
<script>
const STATES = {
  idle: { w: ${Math.round(138 * scale)}, h: ${Math.round(38 * scale)}, r: 999, html: '<span style="margin:auto;font-size:12px;font-weight:600">${params.idleLabel}</span>' },
  upload: { w: ${Math.round(274 * scale)}, h: ${Math.round(48 * scale)}, r: 999, split: ${params.gooSplit}, html: '<span style="font-size:12px;font-weight:500">${params.uploadLabel}</span><span style="font-family:monospace;font-size:12px;color:${params.accentColor}">74%</span>' },
  timer: { w: ${Math.round(220 * scale)}, h: ${Math.round(44 * scale)}, r: 999, split: ${params.gooSplit}, html: '<span style="font-size:12px;font-weight:500">Focus</span><span style="font-family:monospace;font-size:12px;font-weight:700;color:${params.accentColor}">04:12</span>' },
  success: { w: ${Math.round(230 * scale)}, h: ${Math.round(46 * scale)}, r: 999, html: '<span style="margin:auto;font-size:12px;font-weight:600;color:#34d399">✓ ${params.successLabel}</span>' },
  error: { w: ${Math.round(256 * scale)}, h: ${Math.round(48 * scale)}, r: 999, html: '<span style="font-size:12px;font-weight:600;color:#fb7185">${params.errorLabel}</span><span style="font-size:11px;opacity:.75">Retry</span>' },
  call: { w: ${Math.round(344 * scale)}, h: ${Math.round(88 * scale)}, r: 30, html: '<div><div style="font-size:14px;font-weight:700">${params.callLabel}</div><div style="font-size:11px;opacity:.65;margin-top:2px">Live session · 04:12</div></div><span style="padding:6px 12px;border-radius:99px;background:#e11d48;color:#fff;font-size:11px;font-weight:700">End</span>' },
};
function set(id) {
  const s = STATES[id];
  pill.style.width = s.w + 'px'; pill.style.height = s.h + 'px'; pill.style.borderRadius = s.r + 'px';
  pill.innerHTML = s.html;
  sat.style.width = s.split ? s.h + 'px' : '0px';
  sat.style.height = s.h + 'px';
  sat.style.marginLeft = s.split ? '${params.splitGap}px' : '0px';
  sat.style.opacity = s.split ? '1' : '0';
}
set('idle');
</script>
</body>
</html>`;

  return {
    id: `island-${slug}`,
    category: 'dynamic-island',
    title: lookName,
    subtitle: `Adaptive spring-morph Dynamic Island with ${params.gooSplit ? 'SVG gooey split' : 'crisp single pill'} (stiffness ${params.stiffness}, damping ${params.damping}).`,
    brandName: safeBrand,
    settings: {
      surface: params.surface,
      size: params.size,
      stiffness: params.stiffness,
      damping: params.damping,
      mass: params.mass,
      gooSplit: params.gooSplit,
      splitGap: `${params.splitGap}px`,
      accentColor: params.accentColor,
    },
    htmlCode,
    reactCode,
  };
}
