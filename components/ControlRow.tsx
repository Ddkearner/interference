'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  formatValue?: (val: number) => string;
  onChange: (value: number) => void;
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  formatValue,
  onChange,
}: SliderRowProps) {
  const display = formatValue
    ? formatValue(value)
    : step < 1
      ? `${value.toFixed(step < 0.05 ? 3 : 2)}${unit}`
      : `${Math.round(value)}${unit}`;

  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(max - min, 0.0001)) * 100));

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-[12px]">
        <label className="text-[#c5c5d0] select-none truncate">{label}</label>
        <span className="font-mono tabular-nums text-[#a4a4b0] text-[11px] shrink-0">
          {display}
        </span>
      </div>
      <div className="relative flex items-center">
        <div
          className="pointer-events-none absolute left-0 h-[3px] rounded-full bg-[#f5f5f7]/80"
          style={{ width: `${pct}%` }}
        />
        <input
          type="range"
          className="studio-slider relative z-10"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          aria-label={label}
        />
      </div>
    </div>
  );
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  label?: string;
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div className="space-y-1.5">
      {label && <div className="text-[12px] text-[#c5c5d0]">{label}</div>}
      <div className="grid gap-1 p-1 rounded-lg bg-[#17171d] border border-white/[0.06]" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`px-2 py-1.5 text-[11.5px] font-medium rounded-md whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]/60 ${
                active
                  ? 'bg-[#282832] text-[#f5f5f7] shadow-sm'
                  : 'text-[#8e8e9b] hover:text-[#d6d6de]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function ToggleRow({ label, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-0.5">
      <span className="text-[12px] text-[#c5c5d0]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]/60 ${
          checked ? 'bg-[#f08a6c]' : 'bg-white/[0.14]'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-150 ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </div>
  );
}

interface InspectorSectionProps {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export function InspectorSection({
  title,
  defaultOpen = true,
  children,
}: InspectorSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-white/[0.07]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-4 py-3 text-left text-[12.5px] font-semibold text-[#ececf1] hover:bg-white/[0.025] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f08a6c]/50"
      >
        <span>{title}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#8e8e9b] transition-transform duration-150 ${
            open ? 'rotate-0' : '-rotate-90'
          }`}
        />
      </button>
      {open && <div className="px-4 pb-4 space-y-3.5">{children}</div>}
    </div>
  );
}
