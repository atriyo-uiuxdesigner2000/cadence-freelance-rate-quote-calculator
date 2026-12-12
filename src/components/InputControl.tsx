import React, { useEffect, useState } from 'react';

interface InputControlProps {
  id: string;
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  onChange: (nextValue: number) => void;
  rightMeta?: string;
}

export const InputControl: React.FC<InputControlProps> = ({
  id,
  label,
  hint,
  value,
  min,
  max,
  step,
  prefix,
  suffix,
  locale = 'en-US',
  onChange,
  rightMeta,
}) => {
  const [draft, setDraft] = useState<string>(String(value));
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setDraft(String(value));
    }
  }, [value, isEditing]);

  const clampedValue = Math.min(max, Math.max(min, value));
  const progressPct = max > min ? ((clampedValue - min) / (max - min)) * 100 : 0;

  const formattedDisplay = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
  }).format(value);

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(raw);
    const parsed = Number(raw);
    if (raw.trim() !== '' && Number.isFinite(parsed)) {
      onChange(Math.min(max * 10, Math.max(0, parsed)));
    }
  };

  const handleBlur = () => {
    setIsEditing(false);
    const parsed = Number(draft);
    if (!Number.isFinite(parsed) || draft.trim() === '') {
      setDraft(String(value));
      return;
    }
    const clamped = Math.max(0, parsed);
    onChange(clamped);
    setDraft(String(clamped));
  };

  return (
    <div className="space-y-1.5 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <label
            htmlFor={id}
            className="block text-xs font-semibold text-slate-800 leading-snug"
          >
            {label}
          </label>
          {hint && (
            <span className="block text-[11px] text-slate-500 leading-tight mt-0.5">
              {hint}
            </span>
          )}
        </div>

        <div className="shrink-0 flex items-center bg-slate-50 border border-slate-200 rounded-md px-2.5 min-h-[44px] sm:min-h-[36px] focus-within:border-teal-700 focus-within:ring-2 focus-within:ring-teal-700/15 focus-within:bg-white transition-colors">
          {prefix && (
            <span className="text-sm sm:text-xs font-medium text-slate-500 mr-1 select-none">
              {prefix}
            </span>
          )}
          <input
            id={id}
            type={isEditing ? 'number' : 'text'}
            inputMode="decimal"
            value={isEditing ? draft : formattedDisplay}
            onFocus={() => {
              setIsEditing(true);
              setDraft(String(value));
            }}
            onChange={handleNumberChange}
            onBlur={handleBlur}
            className="no-spin w-24 sm:w-22 text-right font-mono text-base sm:text-xs font-semibold text-slate-900 tabular-nums bg-transparent focus:outline-none"
            aria-label={label}
          />
          {suffix && (
            <span className="text-xs sm:text-[11px] font-medium text-slate-500 ml-1 select-none">
              {suffix}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 min-h-[36px] sm:min-h-0">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={clampedValue}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={`${label} slider`}
          className="cadence-slider w-full min-w-0"
          style={{
            background: `linear-gradient(to right, #0f766e 0%, #0f766e ${progressPct}%, #e2e8f0 ${progressPct}%, #e2e8f0 100%)`,
          }}
        />
        {rightMeta && (
          <span className="text-[11px] text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
            {rightMeta}
          </span>
        )}
      </div>
    </div>
  );
};
