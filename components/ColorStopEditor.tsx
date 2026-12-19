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
      <div className="flex items-center justify-between text-[12px]">
        <span className="text-[#a4a4b0]">Colors</span>
        <span className="text-[11px] text-[#7c7c88]">
          {paletteId === 'single'
            ? 'Single hue'
            : paletteId === 'custom'
              ? `Custom · ${customColors.length}/7`
              : PALETTES.find((p) => p.id === paletteId)?.name}
        </span>
      </div>

      {/* Tactile swatch strip instead of noisy stacked list */}
      <div className="grid grid-cols-5 gap-1.5">
        {PALETTES.map((pal) => {
          const active = paletteId === pal.id;
          return (
            <button
              key={pal.id}
              type="button"
              onClick={() => onPaletteChange(pal.id)}
              title={pal.name}
              aria-label={`Palette ${pal.name}`}
              className={`h-7 rounded-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c] ${
                active
                  ? 'ring-2 ring-white ring-offset-2 ring-offset-[#101014] scale-[1.03]'
                  : 'opacity-80 hover:opacity-100'
              }`}
              style={{
                background: `linear-gradient(125deg, ${pal.colors.join(', ')})`,
              }}
            />
          );
        })}

        <button
          type="button"
          onClick={() => onPaletteChange('single')}
          title="Single color"
          aria-label="Single color mode"
          className={`h-7 rounded-md text-[10.5px] font-medium transition-all ${
            paletteId === 'single'
              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#101014] text-white'
              : 'border border-white/[0.12] text-[#b4b4c0] hover:text-white'
          }`}
          style={{ backgroundColor: singleColor }}
        >
          1
        </button>

        <button
          type="button"
          onClick={() => onPaletteChange('custom')}
          title="Custom stops (up to 7)"
          aria-label="Custom palette stops"
          className={`h-7 rounded-md text-[10.5px] font-medium transition-all bg-white/[0.06] ${
            paletteId === 'custom'
              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#101014] text-white bg-white/[0.14]'
              : 'text-[#b4b4c0] hover:text-white hover:bg-white/[0.1]'
          }`}
        >
          Edit
        </button>
      </div>

      {/* Single color picker */}
      {paletteId === 'single' && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-[12px] text-[#a4a4b0]">Hue</span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-[#8e8e9b] uppercase">{singleColor}</span>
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

      {/* Custom up-to-7 stops editor */}
      {paletteId === 'custom' && (
        <div className="space-y-2 pt-1">
          <div
            className="h-3.5 w-full rounded-md"
            style={{
              background: `linear-gradient(90deg, ${customColors.join(', ')})`,
            }}
          />
          <div className="space-y-1">
            {customColors.map((hex, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 py-1"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="color"
                    value={hex}
                    onChange={(e) => handleUpdateStop(idx, e.target.value)}
                    aria-label={`Color stop ${idx + 1}`}
                    className="h-5 w-7 rounded border border-white/15 bg-transparent cursor-pointer p-0 shrink-0"
                  />
                  <span className="font-mono text-[11px] text-[#a4a4b0] uppercase">{hex}</span>
                </div>
                <button
                  type="button"
                  disabled={customColors.length <= 2}
                  onClick={() => handleRemoveStop(idx)}
                  aria-label={`Remove stop ${idx + 1}`}
                  className="p-1 rounded text-[#72727e] hover:text-[#f87171] disabled:opacity-25 disabled:pointer-events-none transition-colors"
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
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-[11.5px] text-[#c8c8d2] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add stop</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
