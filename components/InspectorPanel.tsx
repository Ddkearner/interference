'use client';

import { ArrowLeftRight, BookmarkPlus, RotateCcw, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { ASPECT_RATIOS, SCENES } from '@/lib/presets';
import type {
  AspectRatioId,
  BlendMode,
  CustomLayerImages,
  EasingType,
  IncomingMode,
  InterferenceParams,
  LayerMaskMode,
  PresetDefinition,
  SceneId,
  TimingMode,
  WaveDirection,
  WaveShape,
} from '@/types/interference';
import { ColorStopEditor } from './ColorStopEditor';
import { InspectorSection, SegmentedControl, SliderRow, ToggleRow } from './ControlRow';

interface InspectorPanelProps {
  params: InterferenceParams;
  sceneId: SceneId;
  aspectRatio: AspectRatioId;
  activePresetId: string | null;
  presets: PresetDefinition[];
  customImages: CustomLayerImages;
  onParamChange: <K extends keyof InterferenceParams>(key: K, value: InterferenceParams[K]) => void;
  onSceneChange: (id: SceneId) => void;
  onAspectRatioChange: (ratio: AspectRatioId) => void;
  onSelectPreset: (preset: PresetDefinition) => void;
  onSavePreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  onUploadLayer: (slot: 'outgoing' | 'incoming', file: File) => void;
  onClearLayer: (slot: 'outgoing' | 'incoming') => void;
  onSwapLayers: () => void;
  onReset: () => void;
  onOpenAllPresets: () => void;
}

type InspectorTab = 'look' | 'scene' | 'tune';

export function InspectorPanel({
  params,
  sceneId,
  aspectRatio,
  activePresetId,
  presets,
  customImages,
  onParamChange,
  onSceneChange,
  onAspectRatioChange,
  onSelectPreset,
  onSavePreset,
  onUploadLayer,
  onClearLayer,
  onSwapLayers,
  onReset,
  onOpenAllPresets,
}: InspectorPanelProps) {
  const outInputRef = useRef<HTMLInputElement>(null);
  const inInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<InspectorTab>('look');
  const [savingPreset, setSavingPreset] = useState(false);
  const [presetName, setPresetName] = useState('');

  const handleConfirmSave = () => {
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName('');
    setSavingPreset(false);
  };

  return (
    <aside
      aria-label="Effect controls"
      className="w-full lg:w-[320px] shrink-0 bg-[#101014] border-t lg:border-t-0 lg:border-l border-white/[0.06] flex flex-col lg:h-[calc(100vh-56px)]"
    >
      {/* Serene 3-tab header */}
      <div className="px-4 pt-3.5 pb-3 border-b border-white/[0.06] shrink-0 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.04] flex-1">
            {(
              [
                { id: 'look', label: 'Look' },
                { id: 'scene', label: 'Scene' },
                { id: 'tune', label: 'Fine-tune' },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex-1 py-1.5 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                    active ? 'bg-white/[0.13] text-white' : 'text-[#848492] hover:text-[#dcdce4]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-0.5 ml-2">
            <button
              type="button"
              onClick={() => setSavingPreset((s) => !s)}
              title="Save current look"
              aria-label="Save current look"
              className="p-1.5 rounded-md text-[#8e8e9b] hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <BookmarkPlus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onReset}
              title="Reset to default"
              aria-label="Reset to default"
              className="p-1.5 rounded-md text-[#8e8e9b] hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {savingPreset && (
          <div className="flex items-center gap-2 pt-0.5">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirmSave();
                if (e.key === 'Escape') setSavingPreset(false);
              }}
              placeholder="Name this look…"
              autoFocus
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-[#0b0b0f] border border-white/[0.12] text-[12px] text-white placeholder:text-[#666672] focus:outline-none focus:border-white/30"
            />
            <button
              type="button"
              onClick={handleConfirmSave}
              disabled={!presetName.trim()}
              className="px-3 py-1.5 rounded-md bg-white text-[#09090c] text-[11.5px] font-semibold disabled:opacity-40 whitespace-nowrap"
            >
              Save
            </button>
          </div>
        )}
      </div>

      {/* Tabbed body — spacious, calm, zero clutter */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {tab === 'look' && (
          <div className="p-5 space-y-6">
            {/* Compact curated look picker */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#a4a4b0]">Quick looks</span>
                <button
                  type="button"
                  onClick={onOpenAllPresets}
                  className="text-[11.5px] text-[#e4e4ec] hover:underline underline-offset-4"
                >
                  All {presets.length}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {presets.slice(0, 6).map((preset) => {
                  const active = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                        active
                          ? 'bg-white/[0.12] text-white'
                          : 'bg-white/[0.03] text-[#a4a4b0] hover:bg-white/[0.07] hover:text-[#e8e8ee]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${preset.swatch.join(', ')})`,
                        }}
                      />
                      <span className="text-[11.5px] font-medium truncate">{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-white/[0.06]" />

            {/* Clean Color Swatch Strip */}
            <ColorStopEditor
              paletteId={params.paletteId}
              singleColor={params.singleColor}
              customColors={params.customColors}
              onPaletteChange={(id) => onParamChange('paletteId', id)}
              onSingleColorChange={(hex) => onParamChange('singleColor', hex)}
              onCustomColorsChange={(colors) => onParamChange('customColors', colors)}
            />

            <div className="h-px bg-white/[0.06]" />

            {/* Essential Shape & Motion */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <SegmentedControl<WaveShape>
                  label="Shape"
                  value={params.waveShape}
                  options={[
                    { value: 'ring', label: 'Ring' },
                    { value: 'arc', label: 'Arc' },
                  ]}
                  onChange={(v) => onParamChange('waveShape', v)}
                />
                <SegmentedControl<WaveDirection>
                  label="Direction"
                  value={params.waveDirection}
                  options={[
                    { value: 'outward', label: 'Out' },
                    { value: 'inward', label: 'In' },
                  ]}
                  onChange={(v) => onParamChange('waveDirection', v)}
                />
              </div>

              <SegmentedControl<BlendMode>
                label="Blend"
                value={params.blendMode}
                options={[
                  { value: 'normal', label: 'Normal' },
                  { value: 'screen', label: 'Screen' },
                  { value: 'add', label: 'Add' },
                ]}
                onChange={(v) => onParamChange('blendMode', v)}
              />
            </div>

            <div className="h-px bg-white/[0.06]" />

            {/* Only the 5 essential macro controls */}
            <div className="space-y-4">
              <SliderRow
                label="Wave swell"
                value={params.swell}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('swell', v)}
              />
              <SliderRow
                label="Soft blur"
                value={params.blurAmount}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('blurAmount', v)}
              />
              <SliderRow
                label="Prism split"
                value={params.chromaticSplit}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('chromaticSplit', v)}
              />
              <SliderRow
                label="Edge glow"
                value={params.edgeCling}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('edgeCling', v)}
              />
              <SliderRow
                label="Sparks"
                value={params.sparkCount}
                min={0}
                max={240}
                step={5}
                onChange={(v) => onParamChange('sparkCount', v)}
              />
            </div>
          </div>
        )}

        {tab === 'scene' && (
          <div className="p-5 space-y-6">
            <div className="space-y-2">
              <label htmlFor="scene-select" className="text-[12px] text-[#a4a4b0] block">
                Template
              </label>
              <select
                id="scene-select"
                value={sceneId}
                onChange={(e) => onSceneChange(e.target.value as SceneId)}
                className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[12.5px] text-white focus:outline-none focus:border-white/30"
              >
                {SCENES.map((s) => (
                  <option key={s.id} value={s.id} className="bg-[#14141a]">
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#a4a4b0]">Your images</span>
                <button
                  type="button"
                  onClick={onSwapLayers}
                  className="flex items-center gap-1 text-[11.5px] text-[#b4b4c0] hover:text-white transition-colors"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  <span>Swap</span>
                </button>
              </div>
              <input
                ref={outInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadLayer('outgoing', file);
                  e.target.value = '';
                }}
              />
              <input
                ref={inInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadLayer('incoming', file);
                  e.target.value = '';
                }}
              />
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => outInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-[12px] text-[#e4e4ec] truncate transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0 text-[#8e8e9b]" />
                    <span className="truncate">{customImages.outgoingName || 'Before'}</span>
                  </button>
                  {customImages.outgoingUrl && (
                    <button
                      type="button"
                      onClick={() => onClearLayer('outgoing')}
                      className="w-full text-[11px] text-[#7c7c88] hover:text-[#fca5a5]"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => inInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-[12px] text-[#e4e4ec] truncate transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0 text-[#8e8e9b]" />
                    <span className="truncate">{customImages.incomingName || 'After'}</span>
                  </button>
                  {customImages.incomingUrl && (
                    <button
                      type="button"
                      onClick={() => onClearLayer('incoming')}
                      className="w-full text-[11px] text-[#7c7c88] hover:text-[#fca5a5]"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="h-px bg-white/[0.06]" />

            <div className="space-y-4">
              <SegmentedControl<AspectRatioId>
                label="Canvas ratio"
                value={aspectRatio}
                options={(Object.keys(ASPECT_RATIOS) as AspectRatioId[]).map((id) => ({
                  value: id,
                  label: ASPECT_RATIOS[id].label,
                }))}
                onChange={onAspectRatioChange}
              />
              <SegmentedControl<LayerMaskMode>
                label="Frame style"
                value={params.layerMaskMode}
                options={[
                  { value: 'card', label: 'Card' },
                  { value: 'alpha', label: 'Type' },
                  { value: 'full', label: 'Full' },
                ]}
                onChange={(v) => onParamChange('layerMaskMode', v)}
              />
              <SegmentedControl<IncomingMode>
                label="Reveal"
                value={params.incomingMode}
                options={[
                  { value: 'layer', label: 'Next layer' },
                  { value: 'none', label: 'Transparent' },
                ]}
                onChange={(v) => onParamChange('incomingMode', v)}
              />
            </div>

            <div className="h-px bg-white/[0.06]" />

            {/* Editable brand & copy */}
            <div className="space-y-3">
              <div className="text-[12px] text-[#a4a4b0]">Text & brand</div>
              <input
                type="text"
                aria-label="Creator or brand name"
                placeholder="Creator name"
                value={params.brandName}
                onChange={(e) => {
                  const next = e.target.value;
                  onParamChange('brandName', next);
                  if (params.typographySubtext.startsWith('by ')) {
                    onParamChange('typographySubtext', `by ${next || 'Deepak'}`);
                  }
                }}
                className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[12px] text-white placeholder:text-[#666672] focus:outline-none focus:border-white/30"
              />
              <input
                type="text"
                aria-label="Headline text"
                placeholder="Headline"
                value={params.typographyText}
                onChange={(e) => onParamChange('typographyText', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[12px] text-white placeholder:text-[#666672] focus:outline-none focus:border-white/30"
              />
              <input
                type="text"
                aria-label="Subtitle text"
                placeholder="Subtitle"
                value={params.typographySubtext}
                onChange={(e) => onParamChange('typographySubtext', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[12px] text-white placeholder:text-[#666672] focus:outline-none focus:border-white/30"
              />

              {sceneId === 'typography-title' && (
                <div className="space-y-3 pt-1">
                  <SliderRow
                    label="Text size"
                    value={params.typographyFontScale}
                    min={50}
                    max={160}
                    unit="%"
                    onChange={(v) => onParamChange('typographyFontScale', v)}
                  />
                  <SliderRow
                    label="Letter spacing"
                    value={params.typographyLetterSpacing}
                    min={-6}
                    max={24}
                    step={0.5}
                    unit="px"
                    onChange={(v) => onParamChange('typographyLetterSpacing', v)}
                  />
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-[12px] text-[#a4a4b0]">Text color</span>
                    <input
                      type="color"
                      value={params.typographyColor}
                      onChange={(e) => onParamChange('typographyColor', e.target.value)}
                      className="h-6 w-8 rounded border border-white/15 bg-transparent cursor-pointer p-0"
                    />
                  </div>
                </div>
              )}

              {sceneId === 'payment-modal' && (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      aria-label="Before title"
                      value={params.modalTitleOut}
                      onChange={(e) => onParamChange('modalTitleOut', e.target.value)}
                      className="px-2.5 py-1.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[11.5px] text-white"
                    />
                    <input
                      type="text"
                      aria-label="After title"
                      value={params.modalTitleIn}
                      onChange={(e) => onParamChange('modalTitleIn', e.target.value)}
                      className="px-2.5 py-1.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[11.5px] text-white"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      aria-label="Amount"
                      value={params.modalAmount}
                      onChange={(e) => onParamChange('modalAmount', e.target.value)}
                      className="col-span-2 px-2.5 py-1.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[11.5px] text-white"
                    />
                    <input
                      type="text"
                      aria-label="Currency"
                      value={params.modalCurrency}
                      onChange={(e) => onParamChange('modalCurrency', e.target.value)}
                      className="px-2.5 py-1.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[11.5px] text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      aria-label="Before button"
                      value={params.modalButtonOut}
                      onChange={(e) => onParamChange('modalButtonOut', e.target.value)}
                      className="px-2.5 py-1.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[11.5px] text-white"
                    />
                    <input
                      type="text"
                      aria-label="After button"
                      value={params.modalButtonIn}
                      onChange={(e) => onParamChange('modalButtonIn', e.target.value)}
                      className="px-2.5 py-1.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[11.5px] text-white"
                    />
                  </div>
                </div>
              )}

              {sceneId === 'ai-reveal' && (
                <div className="space-y-3 pt-1">
                  <SliderRow
                    label="Progress ring"
                    value={params.aiPercent}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => onParamChange('aiPercent', v)}
                  />
                  <input
                    type="text"
                    aria-label="Status text"
                    value={params.aiStatusText}
                    onChange={(e) => onParamChange('aiStatusText', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[12px] text-white"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'tune' && (
          <div>
            <InspectorSection title="Motion & timing" defaultOpen={true}>
              <SegmentedControl<TimingMode>
                value={params.timingMode}
                options={[
                  { value: 'automatic', label: 'Auto' },
                  { value: 'completion', label: 'Manual' },
                ]}
                onChange={(v) => onParamChange('timingMode', v)}
              />
              {params.timingMode === 'completion' ? (
                <SliderRow
                  label="Progress"
                  value={params.completion * 100}
                  min={0}
                  max={100}
                  step={0.5}
                  unit="%"
                  onChange={(v) => onParamChange('completion', v / 100)}
                />
              ) : (
                <>
                  <SliderRow
                    label="Speed"
                    value={params.speed}
                    min={0.2}
                    max={2.4}
                    step={0.02}
                    formatValue={(v) => `${v.toFixed(2)}×`}
                    onChange={(v) => onParamChange('speed', v)}
                  />
                  <SliderRow
                    label="Pause between loops"
                    value={params.holdDuration}
                    min={0.1}
                    max={2.2}
                    step={0.05}
                    unit="s"
                    onChange={(v) => onParamChange('holdDuration', v)}
                  />
                </>
              )}
              <SegmentedControl<EasingType>
                label="Feel"
                value={params.easing}
                options={[
                  { value: 'smooth', label: 'Smooth' },
                  { value: 'easeOut', label: 'Settle' },
                  { value: 'snap', label: 'Snap' },
                  { value: 'linear', label: 'Even' },
                ]}
                onChange={(v) => onParamChange('easing', v)}
              />
            </InspectorSection>

            <InspectorSection title="Wave geometry">
              <div className="grid grid-cols-2 gap-3">
                <SliderRow
                  label="Origin X"
                  value={params.sourceX * 100}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => onParamChange('sourceX', v / 100)}
                />
                <SliderRow
                  label="Origin Y"
                  value={params.sourceY * 100}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => onParamChange('sourceY', v / 100)}
                />
              </div>
              {params.waveShape === 'arc' && (
                <>
                  <SliderRow
                    label="Curve"
                    value={params.arcSize * 100}
                    min={15}
                    max={200}
                    unit="%"
                    onChange={(v) => onParamChange('arcSize', v / 100)}
                  />
                  <SliderRow
                    label="Angle"
                    value={params.arcAngle}
                    min={-180}
                    max={180}
                    unit="°"
                    onChange={(v) => onParamChange('arcAngle', v)}
                  />
                </>
              )}
              <SliderRow
                label="Wave width"
                value={params.bandWidth * 100}
                min={5}
                max={55}
                unit="%"
                onChange={(v) => onParamChange('bandWidth', v / 100)}
              />
              <SliderRow
                label="Liquid warp"
                value={params.turbulence}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('turbulence', v)}
              />
              {params.turbulence > 0 && (
                <SliderRow
                  label="Warp detail"
                  value={params.turbulenceScale}
                  min={1}
                  max={8}
                  step={0.1}
                  formatValue={(v) => `${v.toFixed(1)}×`}
                  onChange={(v) => onParamChange('turbulenceScale', v)}
                />
              )}
              <SliderRow
                label="Scale"
                value={params.scale}
                min={50}
                max={200}
                unit="%"
                onChange={(v) => onParamChange('scale', v)}
              />
            </InspectorSection>

            <InspectorSection title="Light & color">
              <SliderRow
                label="Intensity"
                value={params.colorIntensity}
                min={0}
                max={150}
                unit="%"
                onChange={(v) => onParamChange('colorIntensity', v)}
              />
              <SliderRow
                label="Vibrance"
                value={params.colorSaturation}
                min={0}
                max={200}
                unit="%"
                onChange={(v) => onParamChange('colorSaturation', v)}
              />
              <SliderRow
                label="Color shift"
                value={params.colorSpread}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('colorSpread', v)}
              />
              <SliderRow
                label="Glass highlight"
                value={params.rimHighlight}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('rimHighlight', v)}
              />
              <SliderRow
                label="Bright crest"
                value={params.coreBrightness}
                min={0}
                max={150}
                unit="%"
                onChange={(v) => onParamChange('coreBrightness', v)}
              />
              <SliderRow
                label="Outer glow"
                value={params.outerGlow}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('outerGlow', v)}
              />
              <SliderRow
                label="Glow reach"
                value={params.outerGlowSpread}
                min={5}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('outerGlowSpread', v)}
              />
              <SliderRow
                label="Edge clear speed"
                value={params.edgeWipe}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('edgeWipe', v)}
              />
              <SliderRow
                label="Edge thickness"
                value={params.edgeWidth}
                min={10}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('edgeWidth', v)}
              />
            </InspectorSection>

            <InspectorSection title="Sparks & echoes">
              <div className="grid grid-cols-2 gap-3">
                <SliderRow
                  label="Spark size"
                  value={params.sparkSize}
                  min={0.5}
                  max={2.6}
                  step={0.05}
                  formatValue={(v) => `${v.toFixed(1)}×`}
                  onChange={(v) => onParamChange('sparkSize', v)}
                />
                <SliderRow
                  label="Spark speed"
                  value={params.sparkSpeed}
                  min={0.3}
                  max={2.2}
                  step={0.05}
                  formatValue={(v) => `${v.toFixed(1)}×`}
                  onChange={(v) => onParamChange('sparkSpeed', v)}
                />
              </div>
              <SliderRow
                label="Tightness"
                value={params.sparkGather}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('sparkGather', v)}
              />
              <SliderRow
                label="Echoes"
                value={params.echoCount}
                min={0}
                max={6}
                step={1}
                onChange={(v) => onParamChange('echoCount', v)}
              />
              {params.echoCount > 0 && (
                <>
                  <SliderRow
                    label="Spacing"
                    value={params.echoSpacing * 100}
                    min={3}
                    max={22}
                    step={0.5}
                    unit="%"
                    onChange={(v) => onParamChange('echoSpacing', v / 100)}
                  />
                  <SliderRow
                    label="Fade"
                    value={params.echoDecay * 100}
                    min={20}
                    max={95}
                    unit="%"
                    onChange={(v) => onParamChange('echoDecay', v / 100)}
                  />
                </>
              )}
            </InspectorSection>

            <InspectorSection title="Card & backdrop">
              {params.layerMaskMode === 'card' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <SliderRow
                      label="Width"
                      value={params.cardWidth * 100}
                      min={25}
                      max={100}
                      unit="%"
                      onChange={(v) => onParamChange('cardWidth', v / 100)}
                    />
                    <SliderRow
                      label="Height"
                      value={params.cardHeight * 100}
                      min={35}
                      max={100}
                      unit="%"
                      onChange={(v) => onParamChange('cardHeight', v / 100)}
                    />
                  </div>
                  <SliderRow
                    label="Roundness"
                    value={params.cornerRadius}
                    min={0}
                    max={64}
                    unit="px"
                    onChange={(v) => onParamChange('cornerRadius', v)}
                  />
                  <SliderRow
                    label="Shadow"
                    value={params.shadowStrength}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => onParamChange('shadowStrength', v)}
                  />
                </>
              )}
              <SliderRow
                label="Vignette"
                value={params.vignetteStrength}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('vignetteStrength', v)}
              />
              <ToggleRow
                label="Show backdrop"
                checked={params.showBackdrop}
                onChange={(v) => onParamChange('showBackdrop', v)}
              />
              {params.showBackdrop && (
                <>
                  <SliderRow
                    label="Dim"
                    value={params.backdropDim}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => onParamChange('backdropDim', v)}
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-[#a4a4b0]">Backdrop color</span>
                    <input
                      type="color"
                      value={params.backdropTint}
                      onChange={(e) => onParamChange('backdropTint', e.target.value)}
                      className="h-6 w-8 rounded border border-white/15 bg-transparent cursor-pointer p-0"
                    />
                  </div>
                  <SliderRow
                    label="Color mix"
                    value={params.backdropTintMix}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => onParamChange('backdropTintMix', v)}
                  />
                </>
              )}
            </InspectorSection>
          </div>
        )}
      </div>
    </aside>
  );
}
