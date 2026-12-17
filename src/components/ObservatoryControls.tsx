import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import type { ScheduledLanguageId } from '../types/atlas';
import { SCHEDULED_LANGUAGES, getLanguageMeta } from '../lib/languages';

interface LanguageMatrixPickerProps {
  value: ScheduledLanguageId | 'all';
  allowAll?: boolean;
  allLabel?: string;
  onChange: (value: ScheduledLanguageId | 'all') => void;
  ariaLabel?: string;
  compact?: boolean;
}

/**
 * Interactive 22-Scheduled-Language Native Script Picker.
 * Replaces native <select> dropdowns with an authentic multi-script observatory grid.
 */
export function LanguageMatrixPicker({
  value,
  allowAll = false,
  allLabel = 'All 22 Languages + EN',
  onChange,
  ariaLabel = 'Select language',
  compact = false,
}: LanguageMatrixPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const currentMeta = value === 'all' ? null : getLanguageMeta(value);

  const filtered = SCHEDULED_LANGUAGES.filter((lang) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      lang.name.toLowerCase().includes(q) ||
      lang.nativeName.toLowerCase().includes(q) ||
      lang.script.toLowerCase().includes(q) ||
      lang.id.includes(q)
    );
  });

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={ariaLabel}
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-3 rounded-md border border-white/15 bg-[#0D1017] hover:border-[#E5A93C]/50 transition-colors text-left cursor-pointer ${
          compact ? 'px-3.5 py-2 text-sm' : 'px-4 py-2.5 text-base'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {currentMeta ? (
            <>
              <span
                className="w-1 h-4 shrink-0"
                style={{ backgroundColor: currentMeta.color }}
              />
              <span className="font-medium text-slate-100 truncate">
                {currentMeta.name}
              </span>
              <span className="text-slate-400 truncate indic-text">
                {currentMeta.nativeName}
              </span>
            </>
          ) : (
            <span className="font-medium text-slate-100 truncate">{allLabel}</span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          className="absolute left-0 right-0 sm:w-[460px] z-50 mt-2 rounded-md border border-white/15 bg-[#0A0D14] p-4 shadow-2xl"
          role="listbox"
          aria-label={ariaLabel}
        >
          <div className="flex items-center gap-2 mb-3">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter language or script (e.g. Tamil, Devanagari, RTL)..."
              className="flex-1 rounded-md border border-white/15 bg-[#06070B] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#E5A93C]"
            />
            {allowAll && (
              <button
                type="button"
                onClick={() => {
                  onChange('all');
                  setOpen(false);
                }}
                className={`px-3 py-2 rounded-md border text-xs font-medium whitespace-nowrap cursor-pointer ${
                  value === 'all'
                    ? 'border-[#E5A93C] bg-[#E5A93C]/15 text-[#E5A93C]'
                    : 'border-white/15 text-slate-300 hover:border-white/30'
                }`}
              >
                All (23)
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-72 overflow-y-auto pr-1">
            {filtered.map((lang) => {
              const selected = value === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => {
                    onChange(lang.id);
                    setOpen(false);
                  }}
                  className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#E5A93C] bg-[#E5A93C]/10'
                      : 'border-white/10 bg-[#0D1017] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-1 h-3.5 shrink-0"
                      style={{ backgroundColor: lang.color }}
                    />
                    <span className="text-xs font-medium text-slate-200 truncate">
                      {lang.name}
                    </span>
                  </div>
                  <div
                    className={`mt-1 text-sm text-slate-300 truncate indic-text ${
                      lang.rtl ? 'rtl-script text-right' : ''
                    }`}
                  >
                    {lang.nativeName}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface PrecisionStepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  formatValue?: (val: number) => string;
  onChange: (val: number) => void;
  ariaLabel: string;
}

/**
 * Calibrated Scientific Stepper + Fine Scale Rail
 * Replaces generic small HTML range inputs with crisp +/- instrument controls.
 */
export function PrecisionStepper({
  label,
  value,
  min,
  max,
  step,
  formatValue = (v) => String(v),
  onChange,
  ariaLabel,
}: PrecisionStepperProps) {
  const dec = () => {
    const next = Math.max(min, Number((value - step).toFixed(4)));
    onChange(next);
  };
  const inc = () => {
    const next = Math.min(max, Number((value + step).toFixed(4)));
    onChange(next);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-slate-300 font-medium whitespace-nowrap">{label}</span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={dec}
            disabled={value <= min}
            aria-label={`Decrease ${label}`}
            className="w-7 h-7 rounded border border-white/15 bg-[#06070B] text-slate-200 hover:border-[#E5A93C] disabled:opacity-35 flex items-center justify-center cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="min-w-[3.4rem] text-center font-mono tabular-nums text-sm font-semibold text-[#E5A93C]">
            {formatValue(value)}
          </span>
          <button
            type="button"
            onClick={inc}
            disabled={value >= max}
            aria-label={`Increase ${label}`}
            className="w-7 h-7 rounded border border-white/15 bg-[#06070B] text-slate-200 hover:border-[#E5A93C] disabled:opacity-35 flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={ariaLabel}
        className="w-full h-1.5 accent-[#E5A93C] cursor-pointer"
      />
    </div>
  );
}
