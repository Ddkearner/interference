import type { LibraryExportSpec } from './libraryCodeGenerator';
import { FINISH_PALETTES, type TactileParams } from './tactilePresets';

export function buildTactileExport(
  lookName: string,
  params: TactileParams,
  brandName: string
): LibraryExportSpec {
  const safeBrand = (brandName || 'Deepak').trim();
  const slug =
    lookName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tactile-control';
  const pal = FINISH_PALETTES[params.finish];
  const isLight = params.finish === 'aluminum' || params.finish === 'ceramic';

  const reactCode = `'use client';

// ${lookName} — Tactile Material Controls (${params.finish})
// Created with Interference by ${safeBrand}
// Zero external dependencies. Includes milled dial, magnifying glass slider, and ceramic pill switch.

import { useRef, useState } from 'react';

const ACCENT = '${params.accentColor}';
const DETENTS = ${params.detents};
const LENS_ZOOM = ${params.lensZoom.toFixed(2)};

export function TactileControls() {
  const [dial, setDial] = useState(${Math.round(params.initialValue)});
  const [slider, setSlider] = useState(${Math.round(params.initialValue)});
  const [on, setOn] = useState(true);
  const drag = useRef<{ y: number; v: number } | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const angle = -135 + (dial / 100) * 270;
  const setFromX = (x: number) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r) return;
    setSlider(Math.max(0, Math.min(100, ((x - r.left - 24) / (r.width - 48)) * 100)));
  };

  return (
    <div className="p-8 rounded-3xl flex flex-wrap items-center gap-8 max-w-3xl" style={{ background: '${pal.plateBg}', border: '1px solid ${pal.plateBorder}', boxShadow: '0 30px 70px rgba(0,0,0,0.35)' }}>
      {/* Milled Metal Rotary Dial */}
      <div
        role="slider" aria-label="Rotary dial" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(dial)} tabIndex={0}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { y: e.clientY, v: dial }; }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const raw = Math.max(0, Math.min(100, drag.current.v + (drag.current.y - e.clientY) * 0.55));
          setDial(DETENTS > 0 ? Math.round(raw / (100 / DETENTS)) * (100 / DETENTS) : raw);
        }}
        onPointerUp={() => { drag.current = null; }}
        className="w-40 h-40 rounded-full flex items-center justify-center cursor-ns-resize select-none"
        style={{ background: '${pal.wellBg}', boxShadow: 'inset 0 3px 8px rgba(0,0,0,${isLight ? 0.25 : 0.78})' }}
      >
        <div className="w-[74%] h-[74%] rounded-full flex items-center justify-center" style={{ background: '${pal.metalRing}', boxShadow: '0 14px 28px rgba(0,0,0,0.45), inset 0 2px 3px rgba(255,255,255,0.6)' }}>
          <div className="w-full h-full relative rounded-full transition-transform duration-150" style={{ transform: \`rotate(\${angle}deg)\` }}>
            <span className="absolute left-1/2 -translate-x-1/2 top-3 w-1.5 h-5 rounded-full" style={{ background: ACCENT, boxShadow: \`0 0 8px \${ACCENT}\` }} />
          </div>
        </div>
      </div>

      <div className="flex-1 min-w-[240px] flex flex-col gap-6">
        {/* Weighted Magnifying Glass Slider */}
        <div ref={trackRef} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setFromX(e.clientX); }} onPointerMove={(e) => { if (e.buttons) setFromX(e.clientX); }}
          className="relative h-14 rounded-2xl cursor-ew-resize select-none flex items-center px-6"
          style={{ background: '${pal.wellBg}', boxShadow: 'inset 0 3px 8px rgba(0,0,0,${isLight ? 0.22 : 0.75})' }}>
          <div className="w-full h-1 rounded-full overflow-hidden" style={{ background: '${isLight ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.16)'}' }}>
            <div className="h-full" style={{ width: slider + '%', background: ACCENT }} />
          </div>
          <div className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-20 h-11 rounded-full flex items-center justify-center"
            style={{ left: \`calc(24px + (100% - 48px) * \${slider / 100})\`, backdropFilter: \`brightness(1.08) contrast(1.12)\`, background: 'linear-gradient(180deg, rgba(255,255,255,0.34), rgba(255,255,255,0.08))', boxShadow: '0 10px 22px rgba(0,0,0,0.38), inset 0 1.5px 1px rgba(255,255,255,0.85), inset 3px 0 6px rgba(56,189,248,0.22), inset -3px 0 6px rgba(251,146,60,0.22)' }}>
            <span className="w-[1.5px] h-6 rounded-full" style={{ background: ACCENT, transform: \`scale(\${LENS_ZOOM})\` }} />
          </div>
        </div>

        {/* Ceramic Pill Switch */}
        <button role="switch" aria-checked={on} onClick={() => setOn(!on)}
          className="relative w-28 h-14 rounded-full transition-colors cursor-pointer"
          style={{ background: on ? '${pal.switchTrackOn}' : '${pal.switchTrackOff}', boxShadow: 'inset 0 3px 8px rgba(0,0,0,${isLight ? 0.32 : 0.82})' }}>
          <span className="absolute top-1.5 left-1.5 w-11 h-11 rounded-full flex items-center justify-center transition-transform duration-300"
            style={{ background: '${pal.switchThumb}', transform: \`translateX(\${on ? 56 : 0}px)\`, transitionTimingFunction: 'cubic-bezier(0.34,1.42,0.64,1)', boxShadow: '0 8px 16px rgba(0,0,0,0.42), inset 0 2px 2px rgba(255,255,255,0.8)' }}>
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: on ? ACCENT : 'rgba(0,0,0,0.25)', boxShadow: on ? \`0 0 10px \${ACCENT}\` : 'none' }} />
          </span>
        </button>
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
  body{min-height:100vh;display:grid;place-items:center;background:${isLight ? '#d8d8d2' : '#09090d'};font-family:system-ui,sans-serif;padding:24px}
  .deck{padding:36px;border-radius:28px;display:flex;flex-wrap:wrap;align-items:center;gap:36px;background:${pal.plateBg};border:1px solid ${pal.plateBorder};box-shadow:0 30px 70px rgba(0,0,0,.35)}
  .well{width:176px;height:176px;border-radius:50%;display:grid;place-items:center;background:${pal.wellBg};box-shadow:inset 0 3px 8px rgba(0,0,0,${isLight ? 0.25 : 0.8});cursor:ns-resize;touch-action:none}
  .cap{width:128px;height:128px;border-radius:50%;background:${pal.metalRing};box-shadow:0 14px 28px rgba(0,0,0,.45),inset 0 2px 3px rgba(255,255,255,.6);position:relative}
  .needle{position:absolute;left:50%;top:14px;width:6px;height:22px;margin-left:-3px;border-radius:99px;background:${params.accentColor};box-shadow:0 0 8px ${params.accentColor};transform-origin:50% 50px}
  .right{display:flex;flex-direction:column;gap:24px;min-width:250px}
  .track{position:relative;height:56px;border-radius:16px;padding:0 24px;display:flex;align-items:center;background:${pal.wellBg};box-shadow:inset 0 3px 8px rgba(0,0,0,${isLight ? 0.22 : 0.76});cursor:ew-resize;touch-action:none}
  .bar{width:100%;height:4px;border-radius:99px;background:rgba(128,128,128,.25);overflow:hidden}
  .fill{height:100%;background:${params.accentColor};width:${Math.round(params.initialValue)}%}
  .lens{position:absolute;top:50%;transform:translate(-50%,-50%);width:82px;height:44px;border-radius:99px;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.38),rgba(255,255,255,.08));box-shadow:0 10px 22px rgba(0,0,0,.38),inset 0 1.5px 1px rgba(255,255,255,.85),inset 3px 0 6px rgba(56,189,248,.22),inset -3px 0 6px rgba(251,146,60,.22);display:grid;place-items:center}
  .lens i{display:block;width:2px;height:24px;border-radius:9px;background:${params.accentColor}}
  .sw{position:relative;width:112px;height:56px;border:none;border-radius:99px;cursor:pointer;background:${pal.switchTrackOn};box-shadow:inset 0 3px 8px rgba(0,0,0,${isLight ? 0.32 : 0.82})}
  .sw .th{position:absolute;top:6px;left:6px;width:44px;height:44px;border-radius:50%;background:${pal.switchThumb};display:grid;place-items:center;transition:transform .28s cubic-bezier(.34,1.42,.64,1);box-shadow:0 8px 16px rgba(0,0,0,.42),inset 0 2px 2px rgba(255,255,255,.8);transform:translateX(56px)}
  .sw .dot{width:10px;height:10px;border-radius:50%;background:${params.accentColor};box-shadow:0 0 10px ${params.accentColor}}
  .sw.off{background:${pal.switchTrackOff}}
  .sw.off .th{transform:translateX(0)}
  .sw.off .dot{background:rgba(0,0,0,.25);box-shadow:none}
</style>
</head>
<body>
<div class="deck">
  <div class="well" id="dial"><div class="cap"><div class="needle" id="nd"></div></div></div>
  <div class="right">
    <div class="track" id="trk"><div class="bar"><div class="fill" id="fl"></div></div><div class="lens" id="ln"><i></i></div></div>
    <button class="sw" id="sw" aria-label="Toggle switch"><span class="th"><span class="dot"></span></span></button>
  </div>
</div>
<script>
  let dv=${Math.round(params.initialValue)},sv=${Math.round(params.initialValue)},on=true,dy=null;
  const nd=document.getElementById('nd'),fl=document.getElementById('fl'),ln=document.getElementById('ln'),trk=document.getElementById('trk');
  const sync=()=>{nd.style.transform='rotate('+(-135+dv*2.7)+'deg)';fl.style.width=sv+'%';ln.style.left='calc(24px + (100% - 48px) * '+(sv/100)+')';};
  sync();
  dial.onpointerdown=e=>{dy={y:e.clientY,v:dv};dial.setPointerCapture(e.pointerId)};
  dial.onpointermove=e=>{if(!dy)return;let r=Math.max(0,Math.min(100,dy.v+(dy.y-e.clientY)*0.55));dv=${params.detents > 0 ? `Math.round(r/(100/${params.detents}))*(100/${params.detents})` : 'r'};sync()};
  dial.onpointerup=()=>{dy=null};
  const moveS=x=>{const r=trk.getBoundingClientRect();sv=Math.max(0,Math.min(100,((x-r.left-24)/(r.width-48))*100));sync()};
  trk.onpointerdown=e=>{trk.setPointerCapture(e.pointerId);moveS(e.clientX)};
  trk.onpointermove=e=>{if(e.buttons)moveS(e.clientX)};
  sw.onclick=()=>{on=!on;sw.classList.toggle('off',!on)};
</script>
</body>
</html>`;

  return {
    id: `tactile-${slug}`,
    category: 'tactile-controls',
    title: lookName,
    subtitle: `Physically engineered ${params.finish} controls with ${params.detents}-detent dial, ${params.lensZoom.toFixed(2)}× glass slider, spring keys, and ceramic pill switch.`,
    brandName: safeBrand,
    settings: {
      control: params.control,
      finish: params.finish,
      accentColor: params.accentColor,
      detents: params.detents,
      lensZoom: params.lensZoom,
      keyTravel: `${params.keyTravel}mm`,
      stiffness: params.stiffness,
    },
    htmlCode,
    reactCode,
  };
}
