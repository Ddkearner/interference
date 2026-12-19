'use client';

import {
  Check,
  Code2,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  generateAiAgentPrompt,
  generateReactComponentFile,
  generateSingleHtmlFile,
} from '@/lib/codeGenerator';
import type { AspectRatioId, InterferenceParams, SceneId } from '@/types/interference';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  params: InterferenceParams;
  sceneId: SceneId;
  aspectRatio: AspectRatioId;
  onExportPng: () => void;
  onRecordWebm: (durationSec: number, onProgress: (pct: number) => void) => Promise<void>;
  onImportPresetJson: (jsonText: string) => { ok: boolean; error?: string };
}

type ExportTab = 'media' | 'code' | 'prompt' | 'json';

function downloadTextFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export function ExportModal({
  open,
  onClose,
  params,
  sceneId,
  aspectRatio,
  onExportPng,
  onRecordWebm,
  onImportPresetJson,
}: ExportModalProps) {
  const [tab, setTab] = useState<ExportTab>('code');
  const [codeFormat, setCodeFormat] = useState<'html' | 'react'>('html');
  const [promptTarget, setPromptTarget] = useState<'react' | 'html'>('react');
  const [durationSec, setDurationSec] = useState(2.2);
  const [recording, setRecording] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const singleFileCode = useMemo(() => {
    if (!open) return '';
    return codeFormat === 'html'
      ? generateSingleHtmlFile(params, sceneId, aspectRatio)
      : generateReactComponentFile(params, aspectRatio);
  }, [open, codeFormat, params, sceneId, aspectRatio]);

  const aiPromptText = useMemo(() => {
    if (!open) return '';
    return generateAiAgentPrompt(params, sceneId, aspectRatio, promptTarget);
  }, [open, promptTarget, params, sceneId, aspectRatio]);

  const jsonPayload = useMemo(
    () =>
      JSON.stringify(
        {
          format: 'interference-preset',
          author: params.brandName || 'Deepak',
          sceneId,
          aspectRatio,
          params,
        },
        null,
        2
      ),
    [params, sceneId, aspectRatio]
  );

  if (!open) return null;

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleRecord = async () => {
    setRecordError(null);
    setRecording(true);
    setRecordPct(0);
    try {
      await onRecordWebm(durationSec, (pct) => setRecordPct(pct));
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Unable to record video in this browser.');
    } finally {
      setRecording(false);
      setRecordPct(0);
    }
  };

  const handleImport = () => {
    const res = onImportPresetJson(importText);
    if (res.ok) {
      setImportStatus({ ok: true, message: 'Preset applied to studio.' });
      setImportText('');
    } else {
      setImportStatus({ ok: false, message: res.error || 'Invalid JSON preset.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#121218] border border-white/[0.12] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] shrink-0">
          <div>
            <h2 id="export-modal-title" className="text-[16px] font-semibold text-[#f5f5f7]">
              Export Interference
            </h2>
            <p className="text-[12.5px] text-[#8e8e9b] mt-0.5">
              By {params.brandName || 'Deepak'} · {aspectRatio} ·{' '}
              {params.layerMaskMode === 'card'
                ? 'Card mask'
                : params.layerMaskMode === 'alpha'
                  ? 'Alpha type'
                  : 'Full frame'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-2 rounded-lg text-[#8e8e9b] hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Export Tabs */}
        <div className="px-5 pt-4 shrink-0">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#191921] border border-white/[0.06]">
            {(
              [
                { id: 'code', label: 'Single File' },
                { id: 'prompt', label: 'AI Prompt' },
                { id: 'media', label: 'PNG & WebM' },
                { id: 'json', label: 'Preset JSON' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`py-1.5 px-2 text-[12px] font-medium rounded-md whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? 'bg-[#2a2a36] text-white'
                    : 'text-[#8e8e9b] hover:text-[#dcdce4]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {tab === 'code' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#191921] border border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => setCodeFormat('html')}
                    className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                      codeFormat === 'html'
                        ? 'bg-[#2c2c3a] text-white'
                        : 'text-[#8e8e9b] hover:text-white'
                    }`}
                  >
                    Single HTML
                  </button>
                  <button
                    type="button"
                    onClick={() => setCodeFormat('react')}
                    className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                      codeFormat === 'react'
                        ? 'bg-[#2c2c3a] text-white'
                        : 'text-[#8e8e9b] hover:text-white'
                    }`}
                  >
                    React / Next.js
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(singleFileCode, 'code')}
                    className="px-3 py-1.5 rounded-lg bg-white/[0.09] hover:bg-white/[0.15] text-[12px] font-medium text-[#f5f5f7] flex items-center gap-1.5 transition-colors"
                  >
                    {copiedKey === 'code' ? (
                      <Check className="w-3.5 h-3.5 text-[#86efac]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'code' ? 'Copied' : 'Copy code'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        singleFileCode,
                        codeFormat === 'html'
                          ? 'interference-by-deepak.html'
                          : 'InterferenceTransition.tsx',
                        codeFormat === 'html' ? 'text/html' : 'text/typescript'
                      )
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-[#f5f5f7] hover:bg-white text-[#09090c] text-[12px] font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{codeFormat === 'html' ? 'Download .html' : 'Download .tsx'}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[12px] text-[#a4a4b0]">
                <Code2 className="w-3.5 h-3.5 text-[#f08a6c] shrink-0" />
                <span>
                  {codeFormat === 'html'
                    ? 'Self-contained HTML + CSS + WebGL2 shaders + sparks. Double-click to open in any browser.'
                    : 'Zero-dependency React/Next.js component with props for outgoingSrc, incomingSrc, and progress.'}
                </span>
              </div>

              <pre className="h-[300px] overflow-auto rounded-xl bg-[#0c0c10] border border-white/[0.08] p-3.5 text-[11px] font-mono text-[#c4c4d0] leading-relaxed">
                {singleFileCode}
              </pre>
            </div>
          )}

          {tab === 'prompt' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#191921] border border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => setPromptTarget('react')}
                    className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                      promptTarget === 'react'
                        ? 'bg-[#2c2c3a] text-white'
                        : 'text-[#8e8e9b] hover:text-white'
                    }`}
                  >
                    For React / Next.js
                  </button>
                  <button
                    type="button"
                    onClick={() => setPromptTarget('html')}
                    className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                      promptTarget === 'html'
                        ? 'bg-[#2c2c3a] text-white'
                        : 'text-[#8e8e9b] hover:text-white'
                    }`}
                  >
                    For Vanilla HTML
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        aiPromptText,
                        `interference-agent-prompt-${promptTarget}.md`,
                        'text/markdown'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-white/[0.09] hover:bg-white/[0.15] text-[12px] font-medium text-[#f5f5f7] flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save .md</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(aiPromptText, 'prompt')}
                    className="px-3.5 py-1.5 rounded-lg bg-[#f5f5f7] hover:bg-white text-[#09090c] text-[12px] font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    {copiedKey === 'prompt' ? (
                      <Check className="w-3.5 h-3.5 text-[#15803d]" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'prompt' ? 'Prompt copied' : 'Copy Prompt + Code'}</span>
                  </button>
                </div>
              </div>

              <p className="text-[12.5px] text-[#a4a4b0]">
                Paste this into any coding agent to embed your exact wave look, colors, turbulence, echoes, sparks, and instructions into another project.
              </p>

              <pre className="h-[300px] overflow-auto rounded-xl bg-[#0c0c10] border border-white/[0.08] p-3.5 text-[11px] font-mono text-[#c4c4d0] leading-relaxed whitespace-pre-wrap break-words">
                {aiPromptText}
              </pre>
            </div>
          )}

          {tab === 'media' && (
            <>
              <div className="p-4 rounded-xl bg-[#17171f] border border-white/[0.07] space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-[13.5px] font-medium text-[#f5f5f7]">
                      <ImageIcon className="w-4 h-4 text-[#a4a4b0]" />
                      <span>PNG snapshot</span>
                    </div>
                    <p className="text-[12px] text-[#8e8e9b] mt-1">
                      Downloads the exact current frame at full canvas resolution
                      {!params.showBackdrop ? ' with transparency.' : '.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onExportPng}
                    className="px-3.5 py-2 rounded-lg bg-white/[0.09] hover:bg-white/[0.14] text-[#f5f5f7] text-[12.5px] font-medium flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save PNG</span>
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#17171f] border border-white/[0.07] space-y-3.5">
                <div>
                  <div className="flex items-center gap-2 text-[13.5px] font-medium text-[#f5f5f7]">
                    <Film className="w-4 h-4 text-[#f08a6c]" />
                    <span>Record WebM transition</span>
                  </div>
                  <p className="text-[12px] text-[#8e8e9b] mt-1">
                    Plays one clean sweep from 0% to 100% and saves a 60 fps WebM clip.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <label className="text-[12px] text-[#c5c5d0]" htmlFor="webm-duration">
                    Sweep duration
                  </label>
                  <div className="flex items-center gap-3 flex-1 max-w-[210px]">
                    <input
                      id="webm-duration"
                      type="range"
                      min={1.0}
                      max={4.5}
                      step={0.1}
                      value={durationSec}
                      disabled={recording}
                      onChange={(e) => setDurationSec(parseFloat(e.target.value))}
                      className="studio-slider"
                    />
                    <span className="font-mono tabular-nums text-[12px] text-[#c5c5d0] w-9 text-right">
                      {durationSec.toFixed(1)}s
                    </span>
                  </div>
                </div>

                {recording && (
                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full bg-[#f08a6c] transition-all duration-100"
                        style={{ width: `${Math.round(recordPct * 100)}%` }}
                      />
                    </div>
                    <div className="text-[11.5px] text-[#a4a4b0] tabular-nums">
                      Recording transition… {Math.round(recordPct * 100)}%
                    </div>
                  </div>
                )}

                {recordError && (
                  <div className="text-[12px] text-[#fca5a5] bg-[#7f1d1d]/30 border border-[#f87171]/30 rounded-lg px-3 py-2">
                    {recordError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={recording}
                  onClick={handleRecord}
                  className="w-full py-2.5 rounded-lg bg-[#f5f5f7] hover:bg-white text-[#09090c] text-[13px] font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>{recording ? 'Rendering clip…' : 'Record & download WebM'}</span>
                </button>
              </div>
            </>
          )}

          {tab === 'json' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[#c5c5d0]">Current configuration</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(jsonPayload, 'json')}
                    className="flex items-center gap-1.5 text-[12px] font-medium text-[#f08a6c] hover:text-[#f7a890] transition-colors"
                  >
                    {copiedKey === 'json' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'json' ? 'Copied' : 'Copy JSON'}</span>
                  </button>
                </div>
                <pre className="h-44 overflow-auto rounded-lg bg-[#0d0d11] border border-white/[0.08] p-3 text-[11px] font-mono text-[#b8b8c4] leading-relaxed">
                  {jsonPayload}
                </pre>
              </div>

              <div className="space-y-2">
                <label htmlFor="import-json" className="text-[12px] text-[#c5c5d0] block">
                  Import preset JSON
                </label>
                <textarea
                  id="import-json"
                  rows={4}
                  value={importText}
                  onChange={(e) => {
                    setImportText(e.target.value);
                    setImportStatus(null);
                  }}
                  placeholder="Paste an Interference preset JSON payload here…"
                  className="w-full rounded-lg bg-[#0d0d11] border border-white/[0.08] p-3 text-[12px] font-mono text-[#e6e6ec] placeholder:text-[#5c5c68] focus:outline-none focus:border-[#f08a6c]/60 resize-none"
                />
                {importStatus && (
                  <div
                    className={`text-[12px] ${
                      importStatus.ok ? 'text-[#86efac]' : 'text-[#fca5a5]'
                    }`}
                  >
                    {importStatus.message}
                  </div>
                )}
                <button
                  type="button"
                  disabled={!importText.trim()}
                  onClick={handleImport}
                  className="w-full py-2 rounded-lg bg-white/[0.09] hover:bg-white/[0.15] disabled:opacity-40 text-[#f5f5f7] text-[12.5px] font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Apply preset JSON</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
