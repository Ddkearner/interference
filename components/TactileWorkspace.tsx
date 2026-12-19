'use client';

import { useState } from 'react';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { ModuleExportModal } from './ModuleExportModal';
import { TactileLab } from './library/TactileLab';

interface TactileWorkspaceProps {
  brandName: string;
}

export function TactileWorkspace({ brandName }: TactileWorkspaceProps) {
  const [exportSpec, setExportSpec] = useState<LibraryExportSpec | null>(null);

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-6 py-6 sm:py-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="space-y-1">
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-tight text-balance">
            Tactile Material Controls
          </h1>
          <p className="text-[13.5px] text-[#9b9ba8]">
            12 engineered hardware finishes: milled rotary dials, magnifying glass sliders, spring mechanical keys, and glazed ceramic switches.
          </p>
        </div>
        <div className="text-[12px] text-[#787886] whitespace-nowrap">
          by {brandName || 'Deepak'} · Single-file export
        </div>
      </div>

      <TactileLab brandName={brandName} onExport={setExportSpec} />

      <ModuleExportModal spec={exportSpec} onClose={() => setExportSpec(null)} />
    </main>
  );
}
