import type { LibraryExportSpec } from './libraryCodeGenerator';
import type { SheetParams } from './sheetPresets';

function springToBezier(stiffness: number, damping: number, mass: number): string {
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 0.78) return 'cubic-bezier(0.22, 1.18, 0.36, 1)';
  if (zeta < 0.96) return 'cubic-bezier(0.18, 1.04, 0.32, 1)';
  return 'cubic-bezier(0.16, 1, 0.3, 1)';
}

function springDurationMs(stiffness: number, damping: number, mass: number): number {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const settle = (4.2 / Math.max(0.2, zeta * w0)) * 1000;
  return Math.round(Math.max(240, Math.min(680, settle)));
}

export function buildSheetExport(
  lookName: string,
  params: SheetParams,
  brandName: string
): LibraryExportSpec {
  const author = brandName || 'Deepak';
  const isSide = params.placement === 'left' || params.placement === 'right';
  const isFloating = params.placement === 'floating';
  const isLight = params.surface === 'light';
  const isGlass = params.surface === 'glass';
  const bezier = springToBezier(params.stiffness, params.damping, params.mass);
  const durMs = springDurationMs(params.stiffness, params.damping, params.mass);
  const rubberFactor = Math.max(0, params.rubberBand / 100);
  const scaleMin = params.scaleBack ? params.scaleAmount / 100 : 1;

  const sheetBg = isGlass ? `${params.sheetColor}b8` : params.sheetColor;
  const borderCol = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.12)';
  const scrollerStyle = isGlass
    ? `backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)',`
    : '';

  const reactCode = `'use client';

// Sheet, Drawer & Detent Physics (${lookName}) — Interference by ${author}
import { useCallback, useEffect, useRef, useState } from 'react';

export type Detent = 'closed' | 'peek' | 'half' | 'full';

const PLACEMENT: 'bottom' | 'floating' | 'right' | 'left' = '${params.placement}';
const DETENTS_PCT: Record<Exclude<Detent, 'closed'>, number> = {
  peek: ${params.peekPct},
  half: ${params.halfPct},
  full: ${params.fullPct},
};
const DRAWER_WIDTH = ${params.drawerWidth};
const VELOCITY_THRESHOLD = ${params.velocityThreshold}; // px/s
const RUBBER = ${rubberFactor.toFixed(2)};
const SCALE_MIN = ${scaleMin.toFixed(3)};

function rubberBand(overshoot: number, limit = 160): number {
  if (RUBBER <= 0) return 0;
  const d = Math.abs(overshoot);
  const eased = limit * (1 - 1 / ((d * RUBBER) / limit + 1));
  return Math.sign(overshoot) * eased;
}

export function DetentSheet({
  open,
  onOpenChange,
  title = ${JSON.stringify(params.sheetTitle)},
  subtitle = ${JSON.stringify(params.sheetSubtitle)},
  children,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  title?: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  const isSide = PLACEMENT === 'left' || PLACEMENT === 'right';
  const [detent, setDetent] = useState<Detent>(open ? (isSide ? 'full' : 'half') : 'closed');
  const [dragDelta, setDragDelta] = useState(0);
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const startPosRef = useRef(0);
  const samplesRef = useRef<Array<{ t: number; v: number }>>([]);

  useEffect(() => {
    setDetent(open ? (isSide ? 'full' : 'half') : 'closed');
  }, [open, isSide]);

  useEffect(() => {
    if (detent === 'closed') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDetent('closed');
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detent, onOpenChange]);

  const getStageHeight = () => stageRef.current?.clientHeight || window.innerHeight;

  const restSize = useCallback(() => {
    if (isSide) return detent === 'closed' ? 0 : DRAWER_WIDTH;
    if (detent === 'closed') return 0;
    return (DETENTS_PCT[detent] / 100) * getStageHeight();
  }, [detent, isSide]);

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const coord = isSide ? e.clientX : e.clientY;
    startPosRef.current = coord;
    samplesRef.current = [{ t: performance.now(), v: coord }];
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragging) return;
    const coord = isSide ? e.clientX : e.clientY;
    const now = performance.now();
    samplesRef.current.push({ t: now, v: coord });
    if (samplesRef.current.length > 6) samplesRef.current.shift();

    const raw = coord - startPosRef.current;
    if (PLACEMENT === 'right') {
      // Negative raw pulls past open edge -> rubber-band
      setDragDelta(raw < 0 ? rubberBand(raw, 120) : raw);
    } else if (PLACEMENT === 'left') {
      setDragDelta(raw > 0 ? rubberBand(raw, 120) : raw);
    } else {
      const fullH = (DETENTS_PCT.full / 100) * getStageHeight();
      const baseH = restSize();
      const nextH = baseH - raw;
      if (nextH > fullH) {
        setDragDelta(baseH - (fullH + rubberBand(nextH - fullH, 140)));
      } else {
        setDragDelta(raw);
      }
    }
  };

  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);

    const s = samplesRef.current;
    let velocity = 0;
    if (s.length >= 2) {
      const a = s[0];
      const b = s[s.length - 1];
      const dt = Math.max(1, b.t - a.t) / 1000;
      velocity = (b.v - a.v) / dt; // px/s
    }

    if (isSide) {
      const dismissPull = PLACEMENT === 'right' ? dragDelta : -dragDelta;
      const dismissVel = PLACEMENT === 'right' ? velocity : -velocity;
      if (dismissPull > DRAWER_WIDTH * 0.34 || dismissVel > VELOCITY_THRESHOLD) {
        setDetent('closed');
        onOpenChange(false);
      } else {
        setDetent('full');
      }
      setDragDelta(0);
      return;
    }

    const h = getStageHeight();
    const currentH = Math.max(0, restSize() - dragDelta);
    const ordered: Array<{ id: Detent; px: number }> = [
      { id: 'closed', px: 0 },
      { id: 'peek', px: (DETENTS_PCT.peek / 100) * h },
      { id: 'half', px: (DETENTS_PCT.half / 100) * h },
      { id: 'full', px: (DETENTS_PCT.full / 100) * h },
    ];

    // Velocity-aware snap: strong flick jumps one detent in flick direction
    if (Math.abs(velocity) > VELOCITY_THRESHOLD) {
      const idx = ordered.findIndex((o) => o.id === detent);
      const nextIdx = Math.max(0, Math.min(ordered.length - 1, idx + (velocity < 0 ? 1 : -1)));
      const next = ordered[nextIdx].id;
      setDetent(next);
      if (next === 'closed') onOpenChange(false);
    } else {
      let best = ordered[0];
      let minDist = Infinity;
      for (const o of ordered) {
        const d = Math.abs(o.px - currentH);
        if (d < minDist) {
          minDist = d;
          best = o;
        }
      }
      setDetent(best.id);
      if (best.id === 'closed') onOpenChange(false);
    }
    setDragDelta(0);
  };

  const fullPx = isSide ? DRAWER_WIDTH : (DETENTS_PCT.full / 100) * getStageHeight();
  const activePx = Math.max(0, restSize() - (PLACEMENT === 'right' ? dragDelta : PLACEMENT === 'left' ? -dragDelta : dragDelta));
  const progress = Math.max(0, Math.min(1, fullPx > 0 ? activePx / fullPx : 0));
  const transition = dragging ? 'none' : 'transform ${durMs}ms ${bezier}, opacity ${durMs}ms ease';

  const sheetTransform =
    PLACEMENT === 'right'
      ? \`translate3d(\${Math.max(dragDelta, -140)}px, 0, 0) translateX(\${detent === 'closed' && !dragging ? '104%' : '0%'})\`
      : PLACEMENT === 'left'
        ? \`translate3d(\${Math.min(dragDelta, 140)}px, 0, 0) translateX(\${detent === 'closed' && !dragging ? '-104%' : '0%'})\`
        : \`translate3d(0, \${detent === 'closed' && !dragging ? '106%' : \`\${dragDelta}px\`}, 0)\`;

  return (
    <div ref={stageRef} className="fixed inset-0 z-50 pointer-events-none">
      {/* Dimmed backdrop scrim */}
      <div
        onClick={() => ${params.closeOnBackdrop ? `detent !== 'closed' && (setDetent('closed'), onOpenChange(false))` : 'undefined'}}
        style={{
          opacity: progress,
          transition: dragging ? 'none' : 'opacity ${durMs}ms ease',
          background: 'rgba(0,0,0,${(params.dimOpacity / 100).toFixed(2)})',
          backdropFilter: ${params.backdropBlur > 0 ? `'blur(${params.backdropBlur}px)'` : `'none'`},
          pointerEvents: progress > 0.04 ? 'auto' : 'none',
        }}
        className="absolute inset-0"
      />

      {/* Apply scale(1 - (1 - SCALE_MIN) * progress) to your app wrapper for iOS/Vaul depth */}
      <section
        role="dialog"
        aria-modal={detent !== 'closed'}
        aria-label={title}
        style={{
          background: '${sheetBg}',
          color: '${params.inkColor}',
          borderColor: '${borderCol}',
          ${scrollerStyle}
          transform: sheetTransform,
          transition,
          pointerEvents: detent !== 'closed' || dragging ? 'auto' : 'none',
          ...(isSide
            ? {
                position: 'absolute',
                top: 0,
                bottom: 0,
                width: DRAWER_WIDTH,
                maxWidth: '92vw',
                [PLACEMENT]: 0,
                borderLeft: PLACEMENT === 'right' ? '1px solid ${borderCol}' : undefined,
                borderRight: PLACEMENT === 'left' ? '1px solid ${borderCol}' : undefined,
              }
            : {
                position: 'absolute',
                left: ${isFloating ? params.floatingInset : 0},
                right: ${isFloating ? params.floatingInset : 0},
                bottom: ${isFloating ? params.floatingInset : 0},
                height: \`\${detent === 'closed' ? DETENTS_PCT.half : DETENTS_PCT[detent]}%\`,
                borderRadius: ${isFloating ? `'${params.cornerRadius}px'` : `'${params.cornerRadius}px ${params.cornerRadius}px 0 0'`},
                border: '1px solid ${borderCol}',
              }),
        }}
        className="flex flex-col shadow-2xl overflow-hidden"
      >
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="px-5 pt-3 pb-3 cursor-grab active:cursor-grabbing touch-none select-none shrink-0"
        >
          ${params.showHandle && !isSide ? `<div className="mx-auto mb-3 h-1.5 w-10 rounded-full" style={{ background: '${isLight ? 'rgba(15,23,42,0.2)' : 'rgba(255,255,255,0.24)'}' }} />` : ''}
          <h2 className="text-[16px] font-semibold tracking-tight">{title}</h2>
          <p className="text-[12.5px] opacity-65 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-6">
          {children}
        </div>
      </section>
    </div>
  );
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>${lookName} · Sheet & Drawer — by ${author}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;background:#09090d;color:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'Inter',system-ui,sans-serif;overflow:hidden}
  .app{min-height:100vh;padding:48px 28px;background:radial-gradient(circle at 20% 20%,#1e202c,#0d0e14);transform-origin:center top;transition:transform ${durMs}ms ${bezier},border-radius ${durMs}ms ${bezier};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px}
  .app.scaled{transform:scale(${scaleMin.toFixed(3)}) translateY(10px);border-radius:20px}
  .btn{padding:11px 22px;border-radius:12px;border:none;background:${params.accentColor};color:${isLight ? '#fff' : '#09090c'};font-weight:650;font-size:14px;cursor:pointer}
  .scrim{position:fixed;inset:0;background:rgba(0,0,0,${(params.dimOpacity / 100).toFixed(2)});backdrop-filter:blur(${params.backdropBlur}px);opacity:0;pointer-events:none;transition:opacity ${durMs}ms ease}
  .scrim.open{opacity:1;pointer-events:auto}
  .sheet{position:fixed;background:${sheetBg};color:${params.inkColor};border:1px solid ${borderCol};display:flex;flex-direction:column;box-shadow:0 32px 90px rgba(0,0,0,.55);transition:transform ${durMs}ms ${bezier},height ${durMs}ms ${bezier};${
    isSide
      ? `top:0;bottom:0;width:min(${params.drawerWidth}px,92vw);${params.placement}:0;transform:translateX(${params.placement === 'right' ? '104%' : '-104%'});`
      : `left:${isFloating ? params.floatingInset : 0}px;right:${isFloating ? params.floatingInset : 0}px;bottom:${isFloating ? params.floatingInset : 0}px;height:${params.halfPct}vh;border-radius:${isFloating ? `${params.cornerRadius}px` : `${params.cornerRadius}px ${params.cornerRadius}px 0 0`};transform:translateY(108%);`
  }${isGlass ? 'backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);' : ''}}
  .sheet.open{transform:translate3d(0,0,0)}
  .sheet.dragging{transition:none}
  .head{padding:14px 20px 12px;cursor:grab;touch-action:none;user-select:none}
  .grab{width:40px;height:5px;border-radius:999px;background:${isLight ? 'rgba(15,23,42,.2)' : 'rgba(255,255,255,.26)'};margin:0 auto 12px}
  h2{font-size:17px;letter-spacing:-.01em}
  .sub{font-size:13px;opacity:.65;margin-top:3px}
  .body{padding:8px 20px 28px;overflow:auto;flex:1;line-height:1.55;font-size:14px;opacity:.88}
</style>
</head>
<body>
  <div class="app" id="app">
    <h1>${lookName}</h1>
    <p style="opacity:.68;font-size:14px">Velocity-aware ${params.placement} sheet with rubber-band overscroll.</p>
    <button class="btn" id="openBtn">Open ${isSide ? 'Drawer' : 'Sheet'}</button>
  </div>
  <div class="scrim" id="scrim"></div>
  <section class="sheet" id="sheet" role="dialog" aria-modal="true">
    <div class="head" id="head">
      ${params.showHandle && !isSide ? '<div class="grab"></div>' : ''}
      <h2>${params.sheetTitle}</h2>
      <p class="sub">${params.sheetSubtitle}</p>
    </div>
    <div class="body">Drag the handle to test rubber-band resistance, flick velocity, and snap detents. Click outside or press Escape to dismiss.</div>
  </section>
  <script>
    const isSide=${isSide},side='${params.placement}',velMin=${params.velocityThreshold},rubber=${rubberFactor.toFixed(2)};
    const detents=[0,${params.peekPct},${params.halfPct},${params.fullPct}];
    let active=0,start=0,delta=0,dragging=false,samples=[];
    const open=(idx)=>{active=idx;sheet.classList.toggle('open',idx>0);scrim.classList.toggle('open',idx>0);app.classList.toggle('scaled',idx>0&&${params.scaleBack});if(!isSide&&idx>0)sheet.style.height=detents[idx]+'vh';sheet.style.transform='';};
    const rb=(x)=>Math.sign(x)*130*(1-1/((Math.abs(x)*rubber)/130+1));
    openBtn.onclick=()=>open(isSide?3:2);
    ${params.closeOnBackdrop ? 'scrim.onclick=()=>open(0);' : ''}
    addEventListener('keydown',e=>{if(e.key==='Escape')open(0)});
    head.onpointerdown=e=>{head.setPointerCapture(e.pointerId);dragging=true;sheet.classList.add('dragging');start=isSide?e.clientX:e.clientY;samples=[{t:performance.now(),v:start}];};
    head.onpointermove=e=>{if(!dragging)return;const c=isSide?e.clientX:e.clientY;samples.push({t:performance.now(),v:c});if(samples.length>6)samples.shift();const raw=c-start;
      if(side==='right'){delta=raw<0?rb(raw):raw;sheet.style.transform=\`translate3d(\${delta}px,0,0)\`;}
      else if(side==='left'){delta=raw>0?rb(raw):raw;sheet.style.transform=\`translate3d(\${delta}px,0,0)\`;}
      else{const maxPx=innerHeight*(detents[3]/100),basePx=innerHeight*(detents[active]/100),next=basePx-raw;delta=next>maxPx?basePx-(maxPx+rb(next-maxPx)):raw;sheet.style.transform=\`translate3d(0,\${delta}px,0)\`;}
    };
    const end=()=>{if(!dragging)return;dragging=false;sheet.classList.remove('dragging');
      const a=samples[0],b=samples[samples.length-1],vel=samples.length>1?(b.v-a.v)/(Math.max(1,b.t-a.t)/1000):0;
      if(isSide){const pull=side==='right'?delta:-delta,fv=side==='right'?vel:-vel;open(pull>${Math.round(params.drawerWidth * 0.34)}||fv>velMin?0:3);}
      else if(Math.abs(vel)>velMin){open(Math.max(0,Math.min(3,active+(vel<0?1:-1))));}
      else{const cur=(innerHeight*(detents[active]/100)-delta)/innerHeight*100;let best=0,md=1e9;detents.forEach((p,i)=>{const d=Math.abs(p-cur);if(d<md){md=d;best=i}});open(best);}
      delta=0;
    };
    head.onpointerup=end;head.onpointercancel=end;
  </script>
</body>
</html>`;

  return {
    id: `sheet-drawer-${params.placement}`,
    category: 'sheet-drawer',
    title: `Sheet & Drawer — ${lookName}`,
    subtitle: 'Velocity-aware swipe-to-dismiss, rubber-band overscroll, snap detents, and background scale-back.',
    brandName: author,
    settings: {
      Placement: params.placement,
      Surface: params.surface,
      Detents: isSide ? `${params.drawerWidth}px` : `${params.peekPct}% / ${params.halfPct}% / ${params.fullPct}%`,
      Spring: `stiffness ${params.stiffness} · damping ${params.damping} · mass ${params.mass}`,
      RubberBand: `${params.rubberBand}%`,
      VelocityThreshold: `${params.velocityThreshold} px/s`,
      ScaleBack: params.scaleBack ? `${params.scaleAmount}%` : 'off',
    },
    htmlCode,
    reactCode,
  };
}
