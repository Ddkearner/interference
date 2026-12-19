'use client';

import { ArrowLeftRight, BookmarkPlus, RotateCcw, Trash2, Upload } from 'lucide-react';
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
  onDeleteCustomPreset,
  onUploadLayer,
  onClearLayer,
  onSwapLayers,
  onReset,
  onOpenAllPresets,
}: InspectorPanelProps) {
  const outInputRef = useRef<HTMLInputElement>(null);
  const inInputRef = useRef<HTMLInputElement>(null);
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
      className="w-full lg:w-[344px] shrink-0 bg-[#101014] border-t lg:border-t-0 lg:border-l border-white/[0.08] flex flex-col lg:h-[calc(100vh-56px)]"
    >
      {/* Top inspector header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08] shrink-0">
        <span className="text-[13px] font-semibold text-[#f5f5f7]">Controls</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSavingPreset((s) => !s)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium text-[#c5c5d0] hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Reset controls to default"
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium text-[#8e8e9b] hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {savingPreset && (
        <div className="px-4 py-3 border-b border-white/[0.08] bg-[#15151c] flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirmSave();
              if (e.key === 'Escape') setSavingPreset(false);
            }}
            placeholder="Preset name…"
            autoFocus
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-[#0d0d12] border border-white/[0.12] text-[12px] text-white placeholder:text-[#666672] focus:outline-none focus:border-[#f08a6c]/60"
          />
          <button
            type="button"
            onClick={handleConfirmSave}
            disabled={!presetName.trim()}
            className="px-3 py-1.5 rounded-md bg-[#f5f5f7] text-[#09090c] text-[11.5px] font-semibold disabled:opacity-40 whitespace-nowrap"
          >
            Save
          </button>
        </div>
      )}

      {/* Scrollable controls stack */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {/* Scrollable Quick Looks grid (shows all 24+ looks!) */}
        <div className="px-4 py-3 border-b border-white/[0.07] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] text-[#8e8e9b] font-medium">
              Looks ({presets.length})
            </span>
            <button
              type="button"
              onClick={onOpenAllPresets}
              className="text-[11.5px] text-[#f08a6c] hover:text-[#f8a991] transition-colors"
            >
              Browse gallery
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 max-h-[144px] overflow-y-auto pr-0.5">
            {presets.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <div key={preset.id} className="relative group">
                  <button
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-[#202029] border-white/[0.22] text-[#f5f5f7]'
                        : 'bg-[#15151b] border-white/[0.06] text-[#a4a4b0] hover:border-white/[0.14] hover:text-[#ececf1]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/15"
                      style={{
                        background: `linear-gradient(135deg, ${preset.swatch.join(', ')})`,
                      }}
                    />
                    <span className="text-[11.5px] font-medium truncate">{preset.name}</span>
                  </button>
                  {preset.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomPreset(preset.id)}
                      aria-label={`Delete preset ${preset.name}`}
                      className="opacity-0 group-hover:opacity-100 absolute right-1 top-1 p-1 rounded bg-[#15151b] text-[#8e8e9b] hover:text-[#f87171] transition-opacity"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 1. Timing */}
        <InspectorSection title="Timing" defaultOpen={true}>
          <SegmentedControl<TimingMode>
            value={params.timingMode}
            options={[
              { value: 'automatic', label: 'Automatic' },
              { value: 'completion', label: 'Completion' },
            ]}
            onChange={(v) => onParamChange('timingMode', v)}
          />

          {params.timingMode === 'completion' ? (
            <SliderRow
              label="Completion"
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
                label="Start delay"
                value={params.startDelay}
                min={0}
                max={1.5}
                step={0.05}
                unit="s"
                onChange={(v) => onParamChange('startDelay', v)}
              />
              <SliderRow
                label="Hold ends"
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
            label="Easing"
            value={params.easing}
            options={[
              { value: 'smooth', label: 'Smooth' },
              { value: 'easeOut', label: 'Ease out' },
              { value: 'snap', label: 'Snap' },
              { value: 'linear', label: 'Linear' },
            ]}
            onChange={(v) => onParamChange('easing', v)}
          />
        </InspectorSection>

        {/* 2. Source & Organic Wave */}
        <InspectorSection title="Source & Wave" defaultOpen={true}>
          <SegmentedControl<WaveShape>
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
              { value: 'outward', label: 'Outward' },
              { value: 'inward', label: 'Inward' },
            ]}
            onChange={(v) => onParamChange('waveDirection', v)}
          />

          <div className="grid grid-cols-2 gap-3">
            <SliderRow
              label="Source X"
              value={params.sourceX * 100}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(v) => onParamChange('sourceX', v / 100)}
            />
            <SliderRow
              label="Source Y"
              value={params.sourceY * 100}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(v) => onParamChange('sourceY', v / 100)}
            />
          </div>

          {params.waveShape === 'arc' && (
            <>
              <SliderRow
                label="Arc size"
                value={params.arcSize * 100}
                min={15}
                max={200}
                step={1}
                unit="%"
                onChange={(v) => onParamChange('arcSize', v / 100)}
              />
              <SliderRow
                label="Arc angle"
                value={params.arcAngle}
                min={-180}
                max={180}
                step={1}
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
            step={1}
            unit="%"
            onChange={(v) => onParamChange('bandWidth', v / 100)}
          />

          <SliderRow
            label="Organic turbulence"
            value={params.turbulence}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onParamChange('turbulence', v)}
          />
          {params.turbulence > 0 && (
            <SliderRow
              label="Ripple frequency"
              value={params.turbulenceScale}
              min={1}
              max={8}
              step={0.1}
              formatValue={(v) => `${v.toFixed(1)}×`}
              onChange={(v) => onParamChange('turbulenceScale', v)}
            />
          )}
        </InspectorSection>

        {/* 3. Swell & Optics */}
        <InspectorSection title="Swell & Optics" defaultOpen={true}>
          <SliderRow
            label="Swell lift"
            value={params.swell}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onParamChange('swell', v)}
          />
          <SliderRow
            label="Progressive blur"
            value={params.blurAmount}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onParamChange('blurAmount', v)}
          />
          <SliderRow
            label="Color parting (RGB)"
            value={params.chromaticSplit}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onParamChange('chromaticSplit', v)}
          />
          <SliderRow
            label="Rim highlight"
            value={params.rimHighlight}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onParamChange('rimHighlight', v)}
          />
          <SliderRow
            label="Crest core brightness"
            value={params.coreBrightness}
            min={0}
            max={150}
            unit="%"
            onChange={(v) => onParamChange('coreBrightness', v)}
          />
          <SliderRow
            label="Global scale"
            value={params.scale}
            min={50}
            max={200}
            unit="%"
            onChange={(v) => onParamChange('scale', v)}
          />
        </InspectorSection>

        {/* 4. Color & Edges */}
        <InspectorSection title="Color & Edges" defaultOpen={true}>
          <ColorStopEditor
            paletteId={params.paletteId}
            singleColor={params.singleColor}
            customColors={params.customColors}
            onPaletteChange={(id) => onParamChange('paletteId', id)}
            onSingleColorChange={(hex) => onParamChange('singleColor', hex)}
            onCustomColorsChange={(colors) => onParamChange('customColors', colors)}
          />

          <SegmentedControl<BlendMode>
            label="Blend mode"
            value={params.blendMode}
            options={[
              { value: 'normal', label: 'Normal' },
              { value: 'screen', label: 'Screen' },
              { value: 'add', label: 'Add' },
            ]}
            onChange={(v) => onParamChange('blendMode', v)}
          />

          <SliderRow
            label="Color intensity"
            value={params.colorIntensity}
            min={0}
            max={150}
            unit="%"
            onChange={(v) => onParamChange('colorIntensity', v)}
          />
          <SliderRow
            label="Saturation"
            value={params.colorSaturation}
            min={0}
            max={200}
            unit="%"
            onChange={(v) => onParamChange('colorSaturation', v)}
          />
          <SliderRow
            label="Gradient spread"
            value={params.colorSpread}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onParamChange('colorSpread', v)}
          />

          <div className="pt-1 border-t border-white/[0.06] space-y-3">
            <SliderRow
              label="Edge cling"
              value={params.edgeCling}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onParamChange('edgeCling', v)}
            />
            <SliderRow
              label="Edge wipe speed"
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
            <SliderRow
              label="Outer glow"
              value={params.outerGlow}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onParamChange('outerGlow', v)}
            />
            <SliderRow
              label="Glow spread"
              value={params.outerGlowSpread}
              min={5}
              max={100}
              unit="%"
              onChange={(v) => onParamChange('outerGlowSpread', v)}
            />
          </div>
        </InspectorSection>

        {/* 5. Sparks & Echoes */}
        <InspectorSection title="Sparks & Echoes" defaultOpen={true}>
          <SliderRow
            label="Spark count"
            value={params.sparkCount}
            min={0}
            max={240}
            step={5}
            onChange={(v) => onParamChange('sparkCount', v)}
          />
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
            label="Source gather"
            value={params.sparkGather}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onParamChange('sparkGather', v)}
          />

          <div className="pt-1 border-t border-white/[0.06] space-y-3">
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
                  label="Echo spacing"
                  value={params.echoSpacing * 100}
                  min={3}
                  max={22}
                  step={0.5}
                  unit="%"
                  onChange={(v) => onParamChange('echoSpacing', v / 100)}
                />
                <SliderRow
                  label="Echo decay"
                  value={params.echoDecay * 100}
                  min={20}
                  max={95}
                  step={1}
                  unit="%"
                  onChange={(v) => onParamChange('echoDecay', v / 100)}
                />
              </>
            )}
          </div>
        </InspectorSection>

        {/* 6. Brand & Content Editor (Edit ANY text!) */}
        <InspectorSection title="Text & Brand" defaultOpen={false}>
          <div className="space-y-1">
            <label htmlFor="brand-name" className="text-[11.5px] text-[#c5c5d0] block">
              Creator / brand name
            </label>
            <input
              id="brand-name"
              type="text"
              value={params.brandName}
              onChange={(e) => {
                const next = e.target.value;
                onParamChange('brandName', next);
                if (params.typographySubtext.startsWith('by ')) {
                  onParamChange('typographySubtext', `by ${next || 'Deepak'}`);
                }
              }}
              className="w-full px-2.5 py-1.5 rounded-md bg-[#17171d] border border-white/[0.08] text-[12px] text-white focus:outline-none focus:border-[#f08a6c]/60"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="type-title" className="text-[11.5px] text-[#c5c5d0] block">
              Headline text
            </label>
            <input
              id="type-title"
              type="text"
              value={params.typographyText}
              onChange={(e) => onParamChange('typographyText', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md bg-[#17171d] border border-white/[0.08] text-[12px] text-white focus:outline-none focus:border-[#f08a6c]/60"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="type-sub" className="text-[11.5px] text-[#c5c5d0] block">
              Subtitle / credit
            </label>
            <input
              id="type-sub"
              type="text"
              value={params.typographySubtext}
              onChange={(e) => onParamChange('typographySubtext', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md bg-[#17171d] border border-white/[0.08] text-[12px] text-white focus:outline-none focus:border-[#f08a6c]/60"
            />
          </div>

          {sceneId === 'typography-title' && (
            <>
              <SliderRow
                label="Font scale"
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
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#15151b] border border-white/[0.06]">
                <span className="text-[12px] text-[#c5c5d0]">Text color</span>
                <input
                  type="color"
                  value={params.typographyColor}
                  onChange={(e) => onParamChange('typographyColor', e.target.value)}
                  className="h-6 w-8 rounded border border-white/15 bg-transparent cursor-pointer p-0"
                />
              </div>
            </>
          )}

          {sceneId === 'payment-modal' && (
            <div className="space-y-2 pt-1 border-t border-white/[0.06]">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  aria-label="Before modal title"
                  placeholder="Before title"
                  value={params.modalTitleOut}
                  onChange={(e) => onParamChange('modalTitleOut', e.target.value)}
                  className="px-2 py-1.5 rounded-md bg-[#17171d] border border-white/[0.08] text-[11.5px] text-white"
                />
                <input
                  type="text"
                  aria-label="After modal title"
                  placeholder="After title"
                  value={params.modalTitleIn}
                  onChange={(e) => onParamChange('modalTitleIn', e.target.value)}
                  className="px-2 py-1.5 rounded-md bg-[#17171d] border border-white/[0.08] text-[11.5px] text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  aria-label="Amount"
                  placeholder="Amount"
                  value={params.modalAmount}
                  onChange={(e) => onParamChange('modalAmount', e.target.value)}
                  className="col-span-2 px-2 py-1.5 rounded-md bg-[#17171d] border border-white/[0.08] text-[11.5px] text-white"
                />
                <input
                  type="text"
                  aria-label="Currency"
                  placeholder="USD"
                  value={params.modalCurrency}
                  onChange={(e) => onParamChange('modalCurrency', e.target.value)}
                  className="px-2 py-1.5 rounded-md bg-[#17171d] border border-white/[0.08] text-[11.5px] text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  aria-label="Before button label"
                  placeholder="Before button"
                  value={params.modalButtonOut}
                  onChange={(e) => onParamChange('modalButtonOut', e.target.value)}
                  className="px-2 py-1.5 rounded-md bg-[#17171d] border border-white/[0.08] text-[11.5px] text-white"
                />
                <input
                  type="text"
                  aria-label="After button label"
                  placeholder="After button"
                  value={params.modalButtonIn}
                  onChange={(e) => onParamChange('modalButtonIn', e.target.value)}
                  className="px-2 py-1.5 rounded-md bg-[#17171d] border border-white/[0.08] text-[11.5px] text-white"
                />
              </div>
            </div>
          )}

          {sceneId === 'ai-reveal' && (
            <div className="space-y-2 pt-1 border-t border-white/[0.06]">
              <SliderRow
                label="Ring percent"
                value={params.aiPercent}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('aiPercent', v)}
              />
              <input
                type="text"
                aria-label="AI status text"
                placeholder="Generating..."
                value={params.aiStatusText}
                onChange={(e) => onParamChange('aiStatusText', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md bg-[#17171d] border border-white/[0.08] text-[12px] text-white"
              />
            </div>
          )}
        </InspectorSection>

        {/* 7. Layers, Frame & Backdrop */}
        <InspectorSection title="Layers & Backdrop" defaultOpen={false}>
          <div className="space-y-1.5">
            <label htmlFor="scene-select" className="text-[12px] text-[#c5c5d0] block">
              Demo scene
            </label>
            <select
              id="scene-select"
              value={sceneId}
              onChange={(e) => onSceneChange(e.target.value as SceneId)}
              className="w-full px-2.5 py-2 rounded-lg bg-[#17171d] border border-white/[0.08] text-[12px] text-[#f5f5f7] focus:outline-none focus:border-[#f08a6c]/60"
            >
              {SCENES.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#17171d]">
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <SegmentedControl<AspectRatioId>
            label="Aspect ratio"
            value={aspectRatio}
            options={(Object.keys(ASPECT_RATIOS) as AspectRatioId[]).map((id) => ({
              value: id,
              label: ASPECT_RATIOS[id].label,
            }))}
            onChange={onAspectRatioChange}
          />

          <SegmentedControl<LayerMaskMode>
            label="Layer mask"
            value={params.layerMaskMode}
            options={[
              { value: 'card', label: 'Card' },
              { value: 'alpha', label: 'Type' },
              { value: 'full', label: 'Full' },
            ]}
            onChange={(v) => onParamChange('layerMaskMode', v)}
          />

          <SegmentedControl<IncomingMode>
            label="Incoming layer"
            value={params.incomingMode}
            options={[
              { value: 'layer', label: 'Next layer' },
              { value: 'none', label: 'None (reveal)' },
            ]}
            onChange={(v) => onParamChange('incomingMode', v)}
          />

          <div className="space-y-2 pt-1 border-t border-white/[0.06]">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-[#c5c5d0]">Custom images</span>
              <button
                type="button"
                onClick={onSwapLayers}
                className="flex items-center gap-1 text-[11.5px] text-[#a4a4b0] hover:text-white transition-colors"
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

            <div className="grid grid-cols-2 gap-1.5">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => outInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-[#17171d] border border-white/[0.08] hover:border-white/[0.2] text-[11.5px] text-[#dcdce4] transition-colors truncate"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{customImages.outgoingName || 'Before'}</span>
                </button>
                {customImages.outgoingUrl && (
                  <button
                    type="button"
                    onClick={() => onClearLayer('outgoing')}
                    className="w-full text-[11px] text-[#8e8e9b] hover:text-[#fca5a5]"
                  >
                    Clear before
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => inInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-[#17171d] border border-white/[0.08] hover:border-white/[0.2] text-[11.5px] text-[#dcdce4] transition-colors truncate"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{customImages.incomingName || 'After'}</span>
                </button>
                {customImages.incomingUrl && (
                  <button
                    type="button"
                    onClick={() => onClearLayer('incoming')}
                    className="w-full text-[11px] text-[#8e8e9b] hover:text-[#fca5a5]"
                  >
                    Clear after
                  </button>
                )}
              </div>
            </div>
          </div>

          {params.layerMaskMode === 'card' && (
            <>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <SliderRow
                  label="Card width"
                  value={params.cardWidth * 100}
                  min={25}
                  max={100}
                  step={1}
                  unit="%"
                  onChange={(v) => onParamChange('cardWidth', v / 100)}
                />
                <SliderRow
                  label="Card height"
                  value={params.cardHeight * 100}
                  min={35}
                  max={100}
                  step={1}
                  unit="%"
                  onChange={(v) => onParamChange('cardHeight', v / 100)}
                />
              </div>
              <SliderRow
                label="Corner radius"
                value={params.cornerRadius}
                min={0}
                max={64}
                step={1}
                unit="px"
                onChange={(v) => onParamChange('cornerRadius', v)}
              />
              <SliderRow
                label="Drop shadow"
                value={params.shadowStrength}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('shadowStrength', v)}
              />
            </>
          )}

          <SliderRow
            label="Frame vignette"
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
                label="Backdrop dim"
                value={params.backdropDim}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onParamChange('backdropDim', v)}
              />
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#15151b] border border-white/[0.06]">
                <span className="text-[12px] text-[#c5c5d0]">Backdrop tint</span>
                <input
                  type="color"
                  value={params.backdropTint}
                  onChange={(e) => onParamChange('backdropTint', e.target.value)}
                  className="h-6 w-8 rounded border border-white/15 bg-transparent cursor-pointer p-0"
                />
              </div>
              <SliderRow
                label="Tint mix"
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
    </aside>
  );
}
