'use client';

import { Check, Copy, Download, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { buildLibraryAiPrompt, type LibraryExportSpec } from '@/lib/libraryCodeGenerator';

interface ModuleExportModalProps {
  spec: LibraryExportSpec | null;
  onClose: () => void;
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export function ModuleExportModal({ spec, onClose }: ModuleExportModalProps) {
  const [tab, setTab] = useState<'html' | 'react' | 'prompt'>('prompt');
  const [promptTarget, setPromptTarget] = useState<'react' | 'html'>('react');
  const [copied, setCopied] = useState(false);

  const promptText = useMemo(() => {
    if (!spec) return '';
    return buildLibraryAiPrompt(spec, promptTarget);
  }, [spec, promptTarget]);

  if (!spec) return null;

  const activeText =
    tab === 'html' ? spec.htmlCode : tab === 'react' ? spec.reactCode : promptText;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    if (tab === 'html') {
      downloadFile(spec.htmlCode, `${spec.id}.html`, 'text/html');
    } else if (tab === 'react') {
      downloadFile(spec.reactCode, `${spec.id}.tsx`, 'text/typescript');
    } else {
      downloadFile(promptText, `${spec.id}-prompt.md`, 'text/markdown');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#121218] border border-white/[0.12] shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div>
            <h2 className="text-[16px] font-semibold text-white">{spec.title}</h2>
            <p className="text-[12px] text-[#8e8e9b] mt-0.5">
              Zero-dependency export · by {spec.brandName || 'Deepak'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close code export"
            className="p-2 rounded-lg text-[#8e8e9b] hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.04]">
            {(
              [
                { id: 'prompt', label: 'AI Prompt' },
                { id: 'react', label: 'React TSX' },
                { id: 'html', label: 'Single HTML' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                  tab === item.id ? 'bg-white/[0.14] text-white' : 'text-[#8e8e9b] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'prompt' && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.04]">
              {(['react', 'html'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPromptTarget(t)}
                  className={`px-2.5 py-1 rounded text-[11.5px] font-medium ${
                    promptTarget === t ? 'bg-white/[0.14] text-white' : 'text-[#8e8e9b]'
                  }`}
                >
                  {t === 'react' ? 'React' : 'HTML'}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 flex-1 overflow-hidden flex flex-col gap-3">
          <pre className="flex-1 min-h-[260px] max-h-[380px] overflow-auto rounded-xl bg-[#0b0b0f] border border-white/[0.08] p-4 text-[11px] font-mono text-[#c8c8d4] leading-relaxed whitespace-pre-wrap break-words">
            {activeText}
          </pre>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-[12.5px] font-medium text-white flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {tab === 'html' ? 'Download .html' : tab === 'react' ? 'Download .tsx' : 'Save .md'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-2 rounded-lg bg-white hover:bg-white/90 text-[#09090c] text-[12.5px] font-semibold flex items-center gap-1.5"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Copied' : tab === 'prompt' ? 'Copy Prompt + Code' : 'Copy Code'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
