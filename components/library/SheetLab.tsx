'use client';

import { Code2, RotateCcw } from 'lucide-react';
import { useCallback, useState } from 'react';
import { SegmentedControl, SliderRow, ToggleRow } from '@/components/ControlRow';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { buildSheetExport } from '@/lib/sheetExport';
import {
  SHEET_CONTENT_OPTIONS,
  SHEET_LOOKS,
  type SheetContentKind,
  type SheetDetentId,
  type SheetFrame,
  type SheetParams,
  type SheetPlacement,
  type SheetSurface,
} from '@/lib/sheetPresets';
import { SheetStage } from './SheetStage';

interface SheetLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'looks' | 'tune';

export function SheetLab({ brandName, onExport }: SheetLabProps) {
  const [activeLookId, setActiveLookId] = useState<string>(SHEET_LOOKS[0].id);
  const [params, setParams] = useState<SheetParams>(() => ({ ...SHEET_LOOKS[0].params }));
  const [frame, setFrame] = useState<SheetFrame>(SHEET_LOOKS[0].defaultFrame);
  const [detent, setDetent] = useState<SheetDetentId>(SHEET_LOOKS[0].defaultDetent);
  const [tab, setTab] = useState<InspectorTab>('looks');

  const activeLook = SHEET_LOOKS.find((l) => l.id === activeLookId) || SHEET_LOOKS[0];
  const isSide = params.placement === 'left' || params.placement === 'right';

  const updateParam = useCallback(
    <K extends keyof SheetParams>(key: K, value: SheetParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleSelectLook = (id: string) => {
    const look = SHEET_LOOKS.find((l) => l.id === id);
    if (!look) return;
    setActiveLookId(look.id);
    setParams({ ...look.params });
    setFrame(look.defaultFrame);
    setDetent(look.defaultDetent);
  };

  const detentButtons: Array<{ id: SheetDetentId; label: string }> = isSide
    ? [
        { id: 'closed', label: 'Closed' },
        { id: 'full', label: 'Open' },
      ]
    : [
        { id: 'closed', label: 'Closed' },
        { id: 'peek', label: 'Peek' },
        { id: 'half', label: 'Half' },
        { id: 'full', label: 'Full' },
      ];

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Main interactive stage */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          className="relative w-full min-h-[560px] flex-1 rounded-2xl overflow-hidden border border-white/[0.08] flex items-center justify-center p-5 sm:p-8"
          style={{
            background:
              'radial-gradient(circle at 28% 18%, #1c1d26 0%, #101116 58%, #09090d 100%)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="relative z-10 w-full flex items-center justify-center">
            <SheetStage
              params={params}
              frame={frame}
              detent={detent}
              onDetentChange={setDetent}
              brandName={brandName}
            />
          </div>
        </div>

        {/* Detent triggers + frame switch */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {detentButtons.map((btn) => {
              const active = detent === btn.id || (isSide && btn.id === 'full' && detent !== 'closed');
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setDetent(btn.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#f5f5f7] text-[#09090c]'
                      : 'bg-white/[0.05] text-[#a4a4b0] hover:text-white hover:bg-white/[0.1]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
            <span className="ml-1.5 text-[11.5px] text-[#7c7c8c] hidden sm:inline">
              Drag handle or flick to test velocity
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {(
              [
                { id: 'mobile', label: 'Mobile' },
                { id: 'saas', label: 'SaaS' },
                { id: 'photo', label: 'Photo' },
                { id: 'bench', label: 'Bench' },
              ] as Array<{ id: SheetFrame; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFrame(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                  frame === opt.id
                    ? 'bg-white/[0.15] text-white'
                    : 'text-[#8e8e9b] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Slim calm right inspector */}
      <aside className="w-full lg:w-[320px] shrink-0 rounded-2xl bg-[#111116] border border-white/[0.08] flex flex-col max-h-[680px] overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-white/[0.07]">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setTab('looks')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                tab === 'looks' ? 'bg-white text-[#09090c]' : 'text-[#8e8e9b] hover:text-white'
              }`}
            >
              12 Looks
            </button>
            <button
              type="button"
              onClick={() => setTab('tune')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                tab === 'tune' ? 'bg-white text-[#09090c]' : 'text-[#8e8e9b] hover:text-white'
              }`}
            >
              Fine-tune
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleSelectLook(activeLookId)}
            aria-label="Reset current look"
            className="p-1.5 rounded-md text-[#8e8e9b] hover:text-white hover:bg-white/[0.06] transition-colors"
            title="Reset look"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {tab === 'looks' ? (
            <div className="grid grid-cols-2 gap-2.5">
              {SHEET_LOOKS.map((look) => {
                const active = activeLookId === look.id;
                return (
                  <button
                    key={look.id}
                    type="button"
                    onClick={() => handleSelectLook(look.id)}
                    className={`text-left p-2.5 rounded-xl border transition-colors ${
                      active
                        ? 'bg-white/[0.09] border-white/[0.32]'
                        : 'bg-white/[0.025] border-white/[0.06] hover:border-white/[0.16]'
                    }`}
                  >
                    <div
                      className="h-9 w-full rounded-lg mb-2 border border-white/15"
                      style={{ background: look.swatch }}
                    />
                    <div className="text-[12px] font-semibold text-[#f5f5f7] leading-tight truncate">
                      {look.name}
                    </div>
                    <div className="text-[10.5px] text-[#8e8e9b] mt-0.5 leading-snug line-clamp-1">
                      {look.note}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Placement & Surface */}
              <div className="space-y-3">
                <SegmentedControl<SheetPlacement>
                  label="Placement"
                  value={params.placement}
                  options={[
                    { value: 'bottom', label: 'Bottom' },
                    { value: 'floating', label: 'Float' },
                    { value: 'right', label: 'Right' },
                    { value: 'left', label: 'Left' },
                  ]}
                  onChange={(v) => {
                    updateParam('placement', v);
                    const nextSide = v === 'left' || v === 'right';
                    setDetent(nextSide ? 'full' : 'half');
                    if (nextSide && frame === 'mobile') setFrame('saas');
                  }}
                />
                <SegmentedControl<SheetSurface>
                  label="Surface"
                  value={params.surface}
                  options={[
                    { value: 'solid', label: 'Solid' },
                    { value: 'light', label: 'Light' },
                    { value: 'glass', label: 'Glass' },
                    { value: 'matte', label: 'Matte' },
                  ]}
                  onChange={(v) => {
                    setParams((prev) => ({
                      ...prev,
                      surface: v,
                      sheetColor:
                        v === 'light'
                          ? '#fcfcfd'
                          : v === 'matte'
                            ? '#1f2025'
                            : '#13141a',
                      inkColor: v === 'light' ? '#121318' : '#f5f5f7',
                    }));
                  }}
                />
                <SegmentedControl<SheetContentKind>
                  label="Content"
                  value={params.contentKind}
                  options={SHEET_CONTENT_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
                  onChange={(v) => updateParam('contentKind', v)}
                />
              </div>

              {/* Detents / Geometry */}
              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  {isSide ? 'Drawer Geometry' : 'Snap Detents'}
                </div>
                {isSide ? (
                  <SliderRow
                    label="Drawer width"
                    value={params.drawerWidth}
                    min={240}
                    max={480}
                    step={10}
                    unit="px"
                    onChange={(v) => updateParam('drawerWidth', v)}
                  />
                ) : (
                  <>
                    <SliderRow
                      label="Peek height"
                      value={params.peekPct}
                      min={16}
                      max={38}
                      unit="%"
                      onChange={(v) => updateParam('peekPct', v)}
                    />
                    <SliderRow
                      label="Half height"
                      value={params.halfPct}
                      min={42}
                      max={68}
                      unit="%"
                      onChange={(v) => updateParam('halfPct', v)}
                    />
                    <SliderRow
                      label="Full height"
                      value={params.fullPct}
                      min={74}
                      max={96}
                      unit="%"
                      onChange={(v) => updateParam('fullPct', v)}
                    />
                  </>
                )}
                <SliderRow
                  label="Corner radius"
                  value={params.cornerRadius}
                  min={0}
                  max={36}
                  unit="px"
                  onChange={(v) => updateParam('cornerRadius', v)}
                />
              </div>

              {/* Gesture & Spring Physics */}
              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  Detent Physics
                </div>
                <SliderRow
                  label="Rubber-band pull"
                  value={params.rubberBand}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('rubberBand', v)}
                />
                <SliderRow
                  label="Flick threshold"
                  value={params.velocityThreshold}
                  min={180}
                  max={900}
                  step={20}
                  unit="px/s"
                  onChange={(v) => updateParam('velocityThreshold', v)}
                />
                <SliderRow
                  label="Stiffness"
                  value={params.stiffness}
                  min={160}
                  max={520}
                  step={10}
                  onChange={(v) => updateParam('stiffness', v)}
                />
                <SliderRow
                  label="Damping"
                  value={params.damping}
                  min={16}
                  max={48}
                  onChange={(v) => updateParam('damping', v)}
                />
              </div>

              {/* Backdrop Depth */}
              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  Background Depth
                </div>
                <ToggleRow
                  label="Scale back app behind sheet"
                  checked={params.scaleBack}
                  onChange={(v) => updateParam('scaleBack', v)}
                />
                {params.scaleBack && (
                  <SliderRow
                    label="Scale target"
                    value={params.scaleAmount}
                    min={86}
                    max={98}
                    unit="%"
                    onChange={(v) => updateParam('scaleAmount', v)}
                  />
                )}
                <SliderRow
                  label="Backdrop dim"
                  value={params.dimOpacity}
                  min={0}
                  max={80}
                  unit="%"
                  onChange={(v) => updateParam('dimOpacity', v)}
                />
                <SliderRow
                  label="Backdrop blur"
                  value={params.backdropBlur}
                  min={0}
                  max={16}
                  unit="px"
                  onChange={(v) => updateParam('backdropBlur', v)}
                />
                <ToggleRow
                  label="Close on backdrop click"
                  checked={params.closeOnBackdrop}
                  onChange={(v) => updateParam('closeOnBackdrop', v)}
                />
              </div>

              {/* Colors & Copy */}
              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['sheetColor', 'Surface'],
                      ['inkColor', 'Text'],
                      ['accentColor', 'Accent'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex flex-col gap-1 text-[10.5px] text-[#8e8e9b]">
                      <span>{label}</span>
                      <input
                        type="color"
                        value={params[key]}
                        onChange={(e) => updateParam(key, e.target.value)}
                        className="w-full h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
                <label className="flex flex-col gap-1 text-[10.5px] text-[#8e8e9b]">
                  <span>Title</span>
                  <input
                    type="text"
                    value={params.sheetTitle}
                    onChange={(e) => updateParam('sheetTitle', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#15151c] border border-white/[0.1] text-[12px] text-white focus:outline-none focus:border-white/[0.3]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[10.5px] text-[#8e8e9b]">
                  <span>Subtitle</span>
                  <input
                    type="text"
                    value={params.sheetSubtitle}
                    onChange={(e) => updateParam('sheetSubtitle', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#15151c] border border-white/[0.1] text-[12px] text-white focus:outline-none focus:border-white/[0.3]"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildSheetExport(activeLook.name, params, brandName))}
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-white/90 text-[#09090c] text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Code2 className="w-4 h-4" />
            <span>Get Single-File Code</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
