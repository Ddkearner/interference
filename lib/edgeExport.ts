import type { LibraryExportSpec } from './libraryCodeGenerator';
import type { EdgeParams } from './edgePresets';

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return '9, 9, 13';
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

export function buildEdgeExport(
  variantName: string,
  params: EdgeParams,
  brandName: string
): LibraryExportSpec {
  const author = brandName || 'Deepak';
  const rgb = hexToRgb(params.tintColor);
  const tintAlpha = (params.tintOpacity / 100).toFixed(2);
  const isRadial = params.behavior === 'radial';
  const dirCss =
    params.placement === 'bottom'
      ? 'to bottom'
      : params.placement === 'sides'
        ? 'to right'
        : 'to top';

  const reactCode = `'use client';

// Progressive Edge & Scroll Blur (${variantName}) — Interference by ${author}
// Drop inside any relative/sticky container (header, modal bottom, feed, or carousel).
import { useMemo } from 'react';

interface ProgressiveEdgeProps {
  position?: 'top' | 'bottom' | 'left' | 'right';
  spanPx?: number;
  maxBlur?: number;
  layers?: number;
  curve?: number;
  saturation?: number;
  tintColor?: string;
  tintOpacity?: number;
  className?: string;
}

export function ProgressiveEdge({
  position = '${params.placement === 'bottom' ? 'bottom' : params.placement === 'sides' ? 'left' : 'top'}',
  spanPx = ${params.spanPx},
  maxBlur = ${params.maxBlur},
  layers = ${params.layers},
  curve = ${params.curve.toFixed(2)},
  saturation = ${params.saturation},
  tintColor = '${rgb}',
  tintOpacity = ${tintAlpha},
  className = '',
}: ProgressiveEdgeProps) {
  const strata = useMemo(() => {
    const dir =
      position === 'top'
        ? 'to top'
        : position === 'bottom'
          ? 'to bottom'
          : position === 'left'
            ? 'to left'
            : 'to right';

    return Array.from({ length: layers }, (_, i) => {
      const t0 = i / layers;
      const t1 = Math.min(1, (i + 1) / layers);
      const t2 = Math.min(1, (i + 2) / layers);
      const blurPx = Math.max(0.4, Math.pow(t1, curve) * maxBlur);
      const mask = ${
        isRadial
          ? `'radial-gradient(ellipse 68% 64% at 50% 50%, transparent ' + Math.round(t0 * 58) + '%, black ' + Math.round(t2 * 96) + '%)'`
          : `'linear-gradient(' + dir + ', transparent ' + Math.round(t0 * 100) + '%, black ' + Math.round(t1 * 100) + '%, black ' + Math.round(t2 * 100) + '%, transparent 100%)'`
      };
      return { blurPx, mask };
    });
  }, [position, maxBlur, layers, curve]);

  const posStyle: React.CSSProperties = ${
    isRadial
      ? `{ inset: 0 }`
      : `position === 'top'
    ? { top: 0, left: 0, right: 0, height: spanPx }
    : position === 'bottom'
      ? { bottom: 0, left: 0, right: 0, height: spanPx }
      : position === 'left'
        ? { top: 0, bottom: 0, left: 0, width: spanPx }
        : { top: 0, bottom: 0, right: 0, width: spanPx }`
  };

  return (
    <div
      aria-hidden="true"
      className={\`pointer-events-none absolute z-20 \${className}\`}
      style={posStyle}
    >
      {strata.map((s, i) => (
        <div
          key={i}
          className="absolute inset-0"
          style={{
            backdropFilter: \`blur(\${s.blurPx.toFixed(1)}px) saturate(\${saturation}%)\`,
            WebkitBackdropFilter: \`blur(\${s.blurPx.toFixed(1)}px) saturate(\${saturation}%)\`,
            maskImage: s.mask,
            WebkitMaskImage: s.mask,
          }}
        />
      ))}
      <div
        className="absolute inset-0"
        style={{
          background: ${
            isRadial
              ? `\`radial-gradient(ellipse 70% 66% at 50% 50%, rgba(\${tintColor}, 0) 42%, rgba(\${tintColor}, \${tintOpacity}) 100%)\``
              : `\`linear-gradient(\${position === 'top' ? 'to top' : position === 'bottom' ? 'to bottom' : position === 'left' ? 'to left' : 'to right'}, rgba(\${tintColor}, 0) 0%, rgba(\${tintColor}, \${(tintOpacity * 0.45).toFixed(2)}) 52%, rgba(\${tintColor}, \${tintOpacity}) 100%)\``
          },
        }}
      />${
        params.hairline > 0 && !isRadial
          ? `
      <span
        className="absolute left-0 right-0 h-[1px]"
        style={{
          [position === 'bottom' ? 'top' : 'bottom']: 0,
          background: 'rgba(255,255,255,${((params.hairline / 100) * 0.16).toFixed(2)})',
        }}
      />`
          : ''
      }
    </div>
  );
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>${variantName} · Progressive Edge — by ${author}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:${params.behavior === 'tint' ? '#f5f6f8' : '#09090d'};color:${params.behavior === 'tint' ? '#111827' : '#f5f5f7'};font-family:-apple-system,BlinkMacSystemFont,'Inter',system-ui,sans-serif;overflow:hidden}
  .wrap{position:relative;height:100vh;width:100%}
  .scroller{height:100%;overflow-y:auto;padding:${params.spanPx + 36}px max(24px,12vw) ${params.spanPx + 64}px;display:grid;gap:24px}
  .card{border-radius:20px;padding:36px;min-height:190px;display:flex;flex-direction:column;justify-content:flex-end;color:#fff;font-size:22px;font-weight:650;letter-spacing:-.02em}
  .edge{position:fixed;left:0;right:0;${params.placement === 'bottom' ? 'bottom:0;' : 'top:0;'}height:${params.spanPx}px;pointer-events:none;z-index:20}
  .layer{position:absolute;inset:0}
  .tint{position:absolute;inset:0;background:linear-gradient(${dirCss},rgba(${rgb},0) 0%,rgba(${rgb},${(params.tintOpacity / 100 * 0.45).toFixed(2)}) 52%,rgba(${rgb},${tintAlpha}) 100%)}
  .nav{position:fixed;top:0;left:0;right:0;height:68px;z-index:30;padding:0 28px;display:flex;align-items:center;justify-content:space-between;font-weight:600;font-size:14px;pointer-events:none}
</style>
</head>
<body>
  <div class="wrap">
    <div class="nav"><span>Progressive Edge</span><span style="opacity:.6">Scroll to inspect</span></div>
    <div class="edge" id="edge"><div class="tint"></div></div>
    <div class="scroller" id="scroller"></div>
  </div>
  <script>
    const layers=${params.layers},maxBlur=${params.maxBlur},curve=${params.curve.toFixed(2)},sat=${params.saturation};
    for(let i=0;i<layers;i++){
      const t0=i/layers,t1=Math.min(1,(i+1)/layers),t2=Math.min(1,(i+2)/layers);
      const blur=Math.max(0.4,Math.pow(t1,curve)*maxBlur);
      const el=document.createElement('div');
      el.className='layer';
      el.style.backdropFilter=\`blur(\${blur.toFixed(1)}px) saturate(\${sat}%)\`;
      el.style.webkitBackdropFilter=el.style.backdropFilter;
      const mask=${isRadial ? `\`radial-gradient(ellipse 68% 64% at 50% 50%,transparent \${Math.round(t0*58)}%,black \${Math.round(t2*96)}%)\`` : `\`linear-gradient(${dirCss},transparent \${Math.round(t0*100)}%,black \${Math.round(t1*100)}%,black \${Math.round(t2*100)}%,transparent 100%)\``};
      el.style.maskImage=mask;el.style.webkitMaskImage=mask;
      edge.prepend(el);
    }
    const palettes=[['#0ea5e9','#1d4ed8'],['#f08a6c','#be185d'],['#10b981','#0f766e'],['#f59e0b','#b45309'],['#818cf8','#4338ca']];
    for(let i=0;i<10;i++){const [a,b]=palettes[i%palettes.length];const c=document.createElement('div');c.className='card';c.style.background=\`linear-gradient(135deg,\${a},\${b})\`;c.textContent='Content Band 0'+(i+1);scroller.appendChild(c);}
  </script>
</body>
</html>`;

  return {
    id: `progressive-edge-${params.behavior}`,
    category: 'progressive-edge',
    title: `Progressive Edge — ${variantName}`,
    subtitle: 'True multi-layer masked optical blur ramp you drop onto any header, feed, modal, or carousel edge.',
    brandName: author,
    settings: {
      Behavior: params.behavior,
      Placement: params.placement,
      BlurDepth: `${params.maxBlur}px`,
      Span: `${params.spanPx}px`,
      Strata: `${params.layers} stacked masks`,
      Curve: params.curve.toFixed(2),
      Saturation: `${params.saturation}%`,
      Tint: `${params.tintColor} · ${params.tintOpacity}%`,
      Hairline: `${params.hairline}%`,
      VelocityResponse: `${params.velocityStrength}%`,
      Grain: `${params.grain}%`,
    },
    htmlCode,
    reactCode,
  };
}
