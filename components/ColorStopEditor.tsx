'use client';

import { Plus, Trash2 } from 'lucide-react';
import { PALETTES } from '@/lib/presets';
import type { PaletteId } from '@/types/interference';

interface ColorStopEditorProps {
  paletteId: PaletteId;
  singleColor: string;
  customColors: string[];
  onPaletteChange: (id: PaletteId) => void;
  onSingleColorChange: (hex: string) => void;
  onCustomColorsChange: (colors: string[]) => void;
}

export function ColorStopEditor({
  paletteId,
  singleColor,
  customColors,
  onPaletteChange,
  onSingleColorChange,
  onCustomColorsChange,
}: ColorStopEditorProps) {
  const handleUpdateStop = (index: number, hex: string) => {
    const next = [...customColors];
    next[index] = hex;
    onCustomColorsChange(next);
  };

  const handleAddStop = () => {
    if (customColors.length >= 7) return;
    onCustomColorsChange([...customColors, '#f472b6']);
  };

  const handleRemoveStop = (index: number) => {
    if (customColors.length <= 2) return;
    onCustomColorsChange(customColors.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="text-[12px] text-[#c5c5d0]">Palette</div>

      {/* 5 Curated palettes */}
      <div className="grid grid-cols-1 gap-1.5">
        {PALETTES.map((pal) => {
          const active = paletteId === pal.id;
          return (
            <button
              key={pal.id}
              type="button"
              onClick={() => onPaletteChange(pal.id)}
              className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]/60 ${
                active
                  ? 'bg-[#202029] border-white/[0.22] text-[#f5f5f7]'
                  : 'bg-[#15151b] border-white/[0.06] text-[#a4a4b0] hover:border-white/[0.14] hover:text-[#ececf1]'
              }`}
            >
              <span className="text-[12px] font-medium whitespace-nowrap">{pal.name}</span>
              <span
                className="h-3 w-20 rounded-full shrink-0 border border-white/10"
                style={{
                  background: `linear-gradient(90deg, ${pal.colors.join(', ')})`,
                }}
              />
            </button>
          );
        })}

        {/* Single + Custom mode buttons */}
        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => onPaletteChange('single')}
            className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-[12px] font-medium transition-colors ${
              paletteId === 'single'
                ? 'bg-[#202029] border-white/[0.22] text-[#f5f5f7]'
                : 'bg-[#15151b] border-white/[0.06] text-[#a4a4b0] hover:border-white/[0.14]'
            }`}
          >
            <span>Single</span>
            <span
              className="h-3 w-5 rounded-full border border-white/15 shrink-0"
              style={{ backgroundColor: singleColor }}
            />
          </button>

          <button
            type="button"
            onClick={() => onPaletteChange('custom')}
            className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-[12px] font-medium transition-colors ${
              paletteId === 'custom'
                ? 'bg-[#202029] border-white/[0.22] text-[#f5f5f7]'
                : 'bg-[#15151b] border-white/[0.06] text-[#a4a4b0] hover:border-white/[0.14]'
            }`}
          >
            <span>Custom ({customColors.length}/7)</span>
            <span
              className="h-3 w-5 rounded-full border border-white/15 shrink-0"
              style={{
                background: `linear-gradient(90deg, ${customColors.join(', ')})`,
              }}
            />
          </button>
        </div>
      </div>

      {/* Single color picker */}
      {paletteId === 'single' && (
        <div className="flex items-center justify-between gap-3 pt-1 px-2.5 py-2 rounded-lg bg-[#15151b] border border-white/[0.06]">
          <span className="text-[12px] text-[#c5c5d0]">Wave color</span>
          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums text-[11px] text-[#a4a4b0] uppercase">
              {singleColor}
            </span>
            <input
              type="color"
              value={singleColor}
              onChange={(e) => onSingleColorChange(e.target.value)}
              aria-label="Single wave color"
              className="h-6 w-8 rounded border border-white/15 bg-transparent cursor-pointer p-0"
            />
          </div>
        </div>
      )}

      {/* Custom up-to-7 color stops editor */}
      {paletteId === 'custom' && (
        <div className="space-y-2 pt-1">
          <div
            className="h-4 w-full rounded-md border border-white/10"
            style={{
              background: `linear-gradient(90deg, ${customColors.join(', ')})`,
            }}
          />
          <div className="space-y-1.5">
            {customColors.map((hex, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md bg-[#15151b] border border-white/[0.06]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="color"
                    value={hex}
                    onChange={(e) => handleUpdateStop(idx, e.target.value)}
                    aria-label={`Color stop ${idx + 1}`}
                    className="h-5 w-7 rounded border border-white/15 bg-transparent cursor-pointer p-0 shrink-0"
                  />
                  <span className="text-[11.5px] text-[#c5c5d0] tabular-nums">
                    Stop {idx + 1}
                  </span>
                  <span className="font-mono text-[11px] text-[#8e8e9b] uppercase truncate">
                    {hex}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={customColors.length <= 2}
                  onClick={() => handleRemoveStop(idx)}
                  aria-label={`Remove color stop ${idx + 1}`}
                  className="p-1 rounded text-[#7c7c88] hover:text-[#f87171] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          {customColors.length < 7 && (
            <button
              type="button"
              onClick={handleAddStop}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-md border border-dashed border-white/[0.16] text-[12px] text-[#c5c5d0] hover:bg-white/[0.04] hover:border-white/[0.28] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add color stop</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
