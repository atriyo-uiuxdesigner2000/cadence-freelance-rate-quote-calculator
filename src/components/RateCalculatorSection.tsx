import React, { useState } from 'react';
import {
  CURRENCY_CONFIGS,
  CurrencyCode,
  EXPENSE_CATEGORY_META,
  EXPENSE_PRESETS,
  ExpenseBreakdown,
  RegionProfile,
} from '../types/calculator';
import {
  RateCalculationResult,
  formatHours,
  formatMoney,
  sumExpenseBreakdown,
} from '../utils/calculations';
import { InputControl } from './InputControl';

interface RateCalculatorSectionProps {
  currency: CurrencyCode;
  profile: RegionProfile;
  rates: RateCalculationResult;
  onUpdateProfile: (patch: Partial<RegionProfile>) => void;
}

export const RateCalculatorSection: React.FC<RateCalculatorSectionProps> = ({
  currency,
  profile,
  rates,
  onUpdateProfile,
}) => {
  const cfg = CURRENCY_CONFIGS[currency];
  const [activeExpCat, setActiveExpCat] = useState<keyof ExpenseBreakdown>('tools');

  const hasFX = profile.enableCrossBorderFee && profile.crossBorderFeePct > 0;
  const hasGST = currency === 'INR' && profile.enableGST;

  const minHourlyDisplay = hasGST ? rates.clientHourlyRate : rates.preGstHourlyRate;
  const targetHourlyDisplay = hasGST
    ? rates.clientTargetHourlyRate
    : rates.targetHourlyRate;
  const dayRateDisplay = hasGST ? rates.clientDayRate : rates.preGstDayRate;

  const effectiveExpenses = profile.useExpenseBreakdown
    ? sumExpenseBreakdown(profile.expenseBreakdown)
    : profile.annualExpenses;

  const handleCategoryChange = (key: keyof ExpenseBreakdown, raw: number) => {
    const nextBreakdown: ExpenseBreakdown = {
      ...profile.expenseBreakdown,
      [key]: Math.max(0, raw),
    };
    onUpdateProfile({
      useExpenseBreakdown: true,
      expenseBreakdown: nextBreakdown,
      annualExpenses: sumExpenseBreakdown(nextBreakdown),
    });
  };

  const applyExpensePreset = (breakdown: ExpenseBreakdown) => {
    onUpdateProfile({
      useExpenseBreakdown: true,
      expenseBreakdown: { ...breakdown },
      annualExpenses: sumExpenseBreakdown(breakdown),
    });
  };

  const activeCategoryLabel =
    EXPENSE_CATEGORY_META.find((c) => c.key === activeExpCat)?.label ?? 'Tools';

  return (
    <section
      id="rate-calculator"
      aria-labelledby="rate-calculator-heading"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* Left Column: Compact Inputs */}
      <div className="lg:col-span-5 min-w-0 bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_-12px_rgba(15,23,42,0.06)] divide-y divide-slate-100">
        {/* 1. Target = (I + E) / (1 - B/100) */}
        <div className="p-4 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="rate-calculator-heading"
              className="text-sm font-semibold tracking-tight text-slate-900"
            >
              Income & Buffer
            </h2>
            <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
              (I + E) ÷ (1 − B%)
            </span>
          </div>

          <InputControl
            id="desired-take-home"
            label="Take-Home Income (I)"
            value={profile.desiredTakeHome}
            min={cfg.incomeRange.min}
            max={cfg.incomeRange.max}
            step={cfg.incomeRange.step}
            prefix={cfg.symbol}
            locale={cfg.locale}
            onChange={(val) => onUpdateProfile({ desiredTakeHome: val })}
          />

          {/* Compact Expenses (E) + Category Chips */}
          <div className="space-y-2.5 pt-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                Expenses (E)
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {EXPENSE_PRESETS[currency].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyExpensePreset(preset.breakdown)}
                    className="min-h-[36px] sm:min-h-[26px] px-2.5 sm:px-2 py-1 sm:py-0.5 text-[11px] font-medium text-slate-600 bg-slate-100/90 hover:bg-slate-200/80 hover:text-slate-900 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
                <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums ml-1">
                  {formatMoney(effectiveExpenses, currency)}
                </span>
              </div>
            </div>

            {/* 5 Category Chips: Tools, Gear, Space, Tax/Legal, Growth */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-1.5">
              {EXPENSE_CATEGORY_META.map((cat) => {
                const isSelected = activeExpCat === cat.key;
                const val = profile.expenseBreakdown[cat.key];
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setActiveExpCat(cat.key)}
                    className={`min-w-0 min-h-[48px] sm:min-h-0 px-2 sm:px-1.5 py-2 sm:py-1.5 rounded-lg border text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-teal-50/70 border-teal-700 ring-1 ring-teal-700/15 text-teal-950'
                        : 'bg-slate-50/80 border-slate-200/80 text-slate-700 hover:bg-slate-100/80 hover:border-slate-300'
                    }`}
                  >
                    <span className="block text-[11px] font-medium truncate">
                      {cat.label}
                    </span>
                    <span className="block font-mono text-xs sm:text-[11px] font-semibold tabular-nums mt-0.5 truncate">
                      {formatMoney(val, currency, { compact: true })}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Inline editor for the selected expense chip */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
              <label
                htmlFor="active-expense-input"
                className="text-xs font-medium text-slate-700 whitespace-nowrap"
              >
                {activeCategoryLabel} / yr
              </label>
              <div className="flex items-center gap-2.5 flex-1 min-w-0 justify-end">
                <input
                  type="range"
                  min={0}
                  max={currency === 'INR' ? 400000 : 15000}
                  step={currency === 'INR' ? 2500 : 100}
                  value={Math.min(
                    currency === 'INR' ? 400000 : 15000,
                    profile.expenseBreakdown[activeExpCat]
                  )}
                  onChange={(e) =>
                    handleCategoryChange(activeExpCat, Number(e.target.value))
                  }
                  aria-label={`${activeCategoryLabel} slider`}
                  className="cadence-slider flex-1 min-w-[56px] max-w-[120px] sm:max-w-[112px]"
                  style={{
                    background: `linear-gradient(to right, #0f766e 0%, #0f766e ${
                      (Math.min(
                        currency === 'INR' ? 400000 : 15000,
                        profile.expenseBreakdown[activeExpCat]
                      ) /
                        (currency === 'INR' ? 400000 : 15000)) *
                      100
                    }%, #e2e8f0 ${
                      (Math.min(
                        currency === 'INR' ? 400000 : 15000,
                        profile.expenseBreakdown[activeExpCat]
                      ) /
                        (currency === 'INR' ? 400000 : 15000)) *
                      100
                    }%, #e2e8f0 100%)`,
                  }}
                />
                <div className="flex items-center bg-white border border-slate-200 rounded-md px-2 min-h-[44px] sm:min-h-[32px] focus-within:border-teal-700">
                  <span className="text-sm sm:text-xs text-slate-400 mr-1 select-none">
                    {cfg.symbol}
                  </span>
                  <input
                    id="active-expense-input"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={cfg.expenseRange.step}
                    value={profile.expenseBreakdown[activeExpCat]}
                    onChange={(e) =>
                      handleCategoryChange(
                        activeExpCat,
                        Number(e.target.value) || 0
                      )
                    }
                    className="no-spin w-20 sm:w-16 text-right font-mono text-base sm:text-xs font-semibold text-slate-900 tabular-nums bg-transparent focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <InputControl
            id="tax-buffer"
            label="Buffer (B%)"
            hint="Tax, insurance, cash-flow gap"
            value={profile.taxAndBufferPct}
            min={0}
            max={60}
            step={1}
            suffix="%"
            locale={cfg.locale}
            onChange={(val) =>
              onUpdateProfile({ taxAndBufferPct: Math.min(75, Math.max(0, val)) })
            }
          />
        </div>

        {/* 2. Billable Hrs/Yr = (52 - off weeks) * Billable Hrs/Wk */}
        <div className="p-4 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-slate-900">
              Time & Utilization
            </h2>
            <span className="font-mono text-[11px] text-slate-400">
              (52 − {profile.offWeeks}) × {profile.billableHoursPerWeek}h
            </span>
          </div>

          <InputControl
            id="off-weeks"
            label="Off Weeks / Yr"
            value={profile.offWeeks}
            min={0}
            max={26}
            step={1}
            suffix="wks"
            rightMeta={`${rates.workingWeeks} working wks`}
            onChange={(val) =>
              onUpdateProfile({
                offWeeks: Math.min(35, Math.max(0, Math.round(val))),
              })
            }
          />

          <InputControl
            id="billable-hours"
            label="Billable Hrs / Wk"
            value={profile.billableHoursPerWeek}
            min={10}
            max={40}
            step={1}
            suffix="hrs"
            onChange={(val) => {
              const clamped = Math.min(40, Math.max(10, val));
              onUpdateProfile({
                billableHoursPerWeek: clamped,
                totalWeeklyHours: Math.max(profile.totalWeeklyHours, clamped),
              });
            }}
          />

          <InputControl
            id="total-weekly-hours"
            label="Total Work Hrs / Wk"
            value={profile.totalWeeklyHours}
            min={Math.max(25, profile.billableHoursPerWeek)}
            max={55}
            step={1}
            suffix="hrs"
            rightMeta={`${formatHours(rates.nonBillableHoursPerWeek)}h non-billable`}
            onChange={(val) =>
              onUpdateProfile({
                totalWeeklyHours: Math.min(
                  65,
                  Math.max(profile.billableHoursPerWeek, val)
                ),
              })
            }
          />
        </div>

        {/* 3. Smart Region & Fee Toggles */}
        <div className="p-4 sm:p-6 space-y-3.5">
          <span className="block text-sm font-semibold tracking-tight text-slate-900">
            Region & Fees
          </span>

          {currency === 'INR' ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={profile.enable44ADA}
                  onClick={() =>
                    onUpdateProfile({ enable44ADA: !profile.enable44ADA })
                  }
                  className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    profile.enable44ADA
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  44ADA (50% taxable)
                </button>

                <button
                  type="button"
                  aria-pressed={profile.enableGST}
                  onClick={() =>
                    onUpdateProfile({ enableGST: !profile.enableGST })
                  }
                  className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    profile.enableGST
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  +18% GST extra
                </button>

                <button
                  type="button"
                  aria-pressed={profile.enableCrossBorderFee}
                  onClick={() =>
                    onUpdateProfile({
                      enableCrossBorderFee: !profile.enableCrossBorderFee,
                    })
                  }
                  className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    profile.enableCrossBorderFee
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  FX / Gateway Fee
                </button>
              </div>

              {profile.enable44ADA && (
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600">44ADA Taxable Ref (50%)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatMoney(rates.presumptive44ADATaxableIncome, 'INR')}
                  </span>
                </div>
              )}

              {profile.enableCrossBorderFee && (
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2.5">
                  <InputControl
                    id="cross-border-fee"
                    label="FX / Gateway Fee %"
                    value={profile.crossBorderFeePct}
                    min={0.5}
                    max={8}
                    step={0.5}
                    suffix="%"
                    onChange={(val) =>
                      onUpdateProfile({
                        crossBorderFeePct: Math.min(20, Math.max(0, val)),
                      })
                    }
                  />
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={profile.enableCrossBorderFee}
                  onClick={() =>
                    onUpdateProfile({
                      enableCrossBorderFee: !profile.enableCrossBorderFee,
                    })
                  }
                  className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    profile.enableCrossBorderFee
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  FX / Gateway Fee (2–3%)
                </button>

                <button
                  type="button"
                  aria-pressed={profile.enablePlatformBuffer}
                  onClick={() =>
                    onUpdateProfile({
                      enablePlatformBuffer: !profile.enablePlatformBuffer,
                    })
                  }
                  className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    profile.enablePlatformBuffer
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Tax / Platform Buffer
                </button>
              </div>

              {profile.enableCrossBorderFee && (
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2.5">
                  <InputControl
                    id="cross-border-fee"
                    label="FX / Gateway Fee %"
                    value={profile.crossBorderFeePct}
                    min={0.5}
                    max={8}
                    step={0.5}
                    suffix="%"
                    onChange={(val) =>
                      onUpdateProfile({
                        crossBorderFeePct: Math.min(20, Math.max(0, val)),
                      })
                    }
                  />
                </div>
              )}

              {profile.enablePlatformBuffer && (
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2.5 space-y-1.5">
                  <InputControl
                    id="platform-buffer"
                    label="Extra Platform / Tax Buffer %"
                    value={profile.platformBufferPct}
                    min={1}
                    max={15}
                    step={1}
                    suffix="%"
                    rightMeta={`Total B = ${rates.effectiveBufferPct}%`}
                    onChange={(val) =>
                      onUpdateProfile({
                        platformBufferPct: Math.min(25, Math.max(0, val)),
                      })
                    }
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Right Column: Modern Output Cards, Visual Bar & Utilization Chips */}
      <div className="lg:col-span-7 min-w-0 lg:sticky lg:top-6 space-y-4 sm:space-y-5">
        {/* Compact Rate Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Card 1: Min Hourly Rate */}
          <div className="min-w-0 bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_-12px_rgba(15,23,42,0.06)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">
                Min Hourly Rate
              </span>
              {hasGST && (
                <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                  incl. 18% GST
                </span>
              )}
            </div>
            <div className="mt-3 flex items-baseline gap-1.5 min-w-0">
              <span className="font-mono text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 tabular-nums truncate">
                {formatMoney(minHourlyDisplay, currency)}
              </span>
              <span className="text-xs font-medium text-slate-400 shrink-0">/hr</span>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 font-mono tabular-nums">
              {hasFX || hasGST
                ? `Net floor ${formatMoney(rates.netHourlyRate, currency)}/hr`
                : 'Break-even hourly floor'}
            </div>
          </div>

          {/* Card 2: Target Rate (+20% anchor) */}
          <div className="min-w-0 bg-[#0F172A] border border-slate-900 rounded-2xl p-5 sm:p-6 shadow-[0_10px_28px_-12px_rgba(15,23,42,0.35)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-teal-300">
                Target Rate (+20% anchor)
              </span>
              {hasGST && (
                <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                  incl. 18% GST
                </span>
              )}
            </div>
            <div className="mt-3 flex items-baseline gap-1.5 min-w-0">
              <span className="font-mono text-3xl sm:text-4xl font-semibold tracking-tight text-white tabular-nums truncate">
                {formatMoney(targetHourlyDisplay, currency)}
              </span>
              <span className="text-xs font-medium text-slate-400 shrink-0">/hr</span>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-800 text-[11px] text-slate-300 font-mono tabular-nums">
              Negotiation & proposal anchor
            </div>
          </div>
        </div>

        {/* Compact Secondary Metrics: Day Rate, Monthly, Weekly + Annual Target */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_-12px_rgba(15,23,42,0.06)] divide-y divide-slate-100 overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-3">
            <div className="min-w-0 p-4 sm:p-5 border-r border-slate-100 hover:bg-slate-50/60 transition-colors">
              <span className="block text-xs font-medium text-slate-500">Day Rate (×8)</span>
              <span className="mt-1.5 block font-mono text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 tabular-nums truncate">
                {formatMoney(dayRateDisplay, currency)}
              </span>
            </div>

            <div className="min-w-0 p-4 sm:p-5 sm:border-r border-slate-100 hover:bg-slate-50/60 transition-colors">
              <span className="block text-xs font-medium text-slate-500">Monthly Target</span>
              <span className="mt-1.5 block font-mono text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 tabular-nums truncate">
                {formatMoney(rates.monthlyRevenueTarget, currency)}
              </span>
            </div>

            <div className="min-w-0 col-span-2 sm:col-span-1 p-4 sm:p-5 border-t sm:border-t-0 border-slate-100 hover:bg-slate-50/60 transition-colors">
              <span className="block text-xs font-medium text-slate-500">Weekly Target</span>
              <span className="mt-1.5 block font-mono text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 tabular-nums truncate">
                {formatMoney(rates.weeklyRevenueTarget, currency)}
              </span>
            </div>
          </div>

          <div className="px-4 sm:px-5 py-3.5 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 font-mono tabular-nums">
            <span>
              Annual Target:{' '}
              <strong className="text-slate-900">
                {formatMoney(rates.annualRevenueTarget, currency)}
              </strong>
            </span>
            <span>
              {rates.annualBillableHours.toLocaleString(cfg.locale)} billable hrs/yr
            </span>
          </div>
        </div>

        {/* Compact Billable vs Non-Billable Bar */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_-12px_rgba(15,23,42,0.06)] space-y-3.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold tracking-tight text-slate-900">
              Billable vs Non-Billable ({profile.totalWeeklyHours}h/wk)
            </span>
            <span className="font-mono font-semibold text-slate-700 tabular-nums whitespace-nowrap">
              {rates.billablePct}% / {rates.nonBillablePct}%
            </span>
          </div>

          <div
            className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex gap-0.5"
            role="img"
            aria-label={`${rates.billablePct}% billable, ${rates.nonBillablePct}% non-billable`}
          >
            <div
              className="h-full bg-teal-700 rounded-l-full transition-all duration-150"
              style={{ width: `${rates.billableSharePct}%` }}
            />
            <div
              className="h-full bg-slate-300 rounded-r-full transition-all duration-150"
              style={{ width: `${Math.max(0, 100 - rates.billableSharePct)}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal-700 shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-slate-900 font-mono">
                  {profile.billableHoursPerWeek}h
                </strong>{' '}
                billable
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-300 shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-slate-900 font-mono">
                  {formatHours(rates.nonBillableHoursPerWeek)}h
                </strong>{' '}
                admin, sales, learning
              </span>
            </div>
          </div>
        </div>

        {/* 20h / 25h / 30h Utilization Chips */}
        <div
          id="utilization-scenarios"
          className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_-12px_rgba(15,23,42,0.06)] space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-tight text-slate-900">
              Utilization Scenarios
            </span>
            <span className="text-[11px] text-slate-400">
              Click chip to apply pace
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {rates.scenarios.map((row) => (
              <button
                key={row.hoursPerWeek}
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    billableHoursPerWeek: row.hoursPerWeek,
                    totalWeeklyHours: Math.max(
                      profile.totalWeeklyHours,
                      row.hoursPerWeek
                    ),
                  })
                }
                aria-pressed={row.isCurrent}
                className={`min-w-0 min-h-[44px] p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  row.isCurrent
                    ? 'bg-teal-50/70 border-teal-700 ring-1 ring-teal-700/15'
                    : 'bg-slate-50/70 border-slate-200/80 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                    {row.hoursPerWeek}h/wk
                  </span>
                  {row.isCurrent && (
                    <span className="text-[10px] font-semibold text-teal-800 whitespace-nowrap">
                      Active
                    </span>
                  )}
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-slate-900 tabular-nums truncate">
                  {formatMoney(row.preGstHourlyRate, currency)}
                  <span className="text-[11px] font-normal text-slate-500">/h</span>
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums truncate">
                  {row.annualHours.toLocaleString(cfg.locale)}h/yr ·{' '}
                  {formatMoney(row.dayRate, currency)}/d
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
