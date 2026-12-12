import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  CURRENCY_CONFIGS,
  CurrencyCode,
  MILESTONE_PRESETS,
  MilestonePresetId,
  ProjectQuoteInputs,
  RateTier,
  RegionProfile,
} from '../types/calculator';
import {
  ProjectQuoteResult,
  RateCalculationResult,
  copyTextToClipboard,
  formatHours,
  formatMoney,
} from '../utils/calculations';
import { InputControl } from './InputControl';

interface ProjectQuoteSectionProps {
  currency: CurrencyCode;
  profile: RegionProfile;
  rates: RateCalculationResult;
  quoteInputs: ProjectQuoteInputs;
  quoteResult: ProjectQuoteResult;
  onUpdateQuote: (patch: Partial<ProjectQuoteInputs>) => void;
}

export const ProjectQuoteSection: React.FC<ProjectQuoteSectionProps> = ({
  currency,
  profile,
  rates,
  quoteInputs,
  quoteResult,
  onUpdateQuote,
}) => {
  const [copied, setCopied] = useState(false);
  const cfg = CURRENCY_CONFIGS[currency];
  const hasFX = profile.enableCrossBorderFee && profile.crossBorderFeePct > 0;
  const hasGST = currency === 'INR' && profile.enableGST;

  const rateTierOptions: Array<{ id: RateTier; label: string; value: number }> = [
    { id: 'min', label: 'Min Hourly', value: rates.preGstHourlyRate },
    { id: 'target', label: 'Target (+20%)', value: rates.targetHourlyRate },
  ];

  const handleMilestonePreset = (presetId: MilestonePresetId) => {
    onUpdateQuote({
      milestonePreset: presetId,
      milestones: MILESTONE_PRESETS[presetId].milestones.map((m) => ({ ...m })),
    });
  };

  const handleMilestonePctChange = (index: number, nextPct: number) => {
    const safePct = Math.min(100, Math.max(0, nextPct));
    const updated = quoteInputs.milestones.map((m, idx) =>
      idx === index ? { ...m, pct: safePct } : m
    );
    onUpdateQuote({
      milestonePreset: 'custom',
      milestones: updated,
    });
  };

  const buildPlainTextSummary = (): string => {
    const title = quoteInputs.projectTitle.trim() || 'Fixed Project Quote';
    const lines = [
      title,
      '='.repeat(Math.min(title.length, 44)),
      `Base Scope: ${formatHours(quoteResult.baseHours)}h @ ${formatMoney(quoteResult.hourlyRateUsed, currency)}/hr = ${formatMoney(quoteResult.baseAmount, currency)}`,
      `Revision Buffer (+${quoteInputs.revisionBufferPct}% / ${formatHours(quoteResult.revisionHours)}h): ${formatMoney(quoteResult.revisionAmount, currency)}`,
    ];

    if (quoteInputs.enableRushFee && quoteResult.rushAmount > 0) {
      lines.push(
        `Rush Surcharge (+${quoteInputs.rushFeePct}%): ${formatMoney(quoteResult.rushAmount, currency)}`
      );
    }

    lines.push('');
    if (hasGST) {
      lines.push(`Subtotal: ${formatMoney(quoteResult.projectSubtotal, currency)}`);
      lines.push(`GST (18%): ${formatMoney(quoteResult.gstAmount, currency)}`);
      lines.push(`Total Fixed Quote (Incl. GST): ${formatMoney(quoteResult.totalClientQuote, currency)}`);
    } else {
      lines.push(`Total Fixed Quote: ${formatMoney(quoteResult.totalClientQuote, currency)}`);
    }

    lines.push(
      `Estimated Timeline: ~${quoteResult.estimatedDeliveryWeeks.toFixed(1)} weeks (${formatHours(quoteResult.totalHours)}h total)`
    );
    lines.push(
      `Revisions: ${quoteInputs.includedRevisions} free ${quoteInputs.includedRevisions === 1 ? 'round' : 'rounds'} included · Extra revisions @ ${formatMoney(quoteResult.overrunHourlyRate, currency)}/hr`
    );

    if (quoteResult.milestoneBreakdown.length > 0) {
      const mStr = quoteResult.milestoneBreakdown
        .map((m) => `${m.label} ${m.pct}% (${formatMoney(m.totalAmount, currency)})`)
        .join(' · ');
      lines.push(`Milestones: ${mStr}`);
    }

    return lines.join('\n');
  };

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(buildPlainTextSummary());
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([buildPlainTextSummary()], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = (quoteInputs.projectTitle || 'project-quote')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    link.href = url;
    link.download = `${slug || 'project-quote'}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="project-quote"
      aria-labelledby="project-quote-heading"
      className="pt-8 border-t border-slate-200/90"
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="project-quote-heading"
          className="text-base font-semibold text-slate-900"
        >
          Project Quote & Scope Protection
        </h2>
        <span className="text-xs font-mono text-slate-500 tabular-nums">
          Using {formatMoney(quoteResult.hourlyRateUsed, currency)}/hr
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Compact Scope Controls */}
        <div className="lg:col-span-5 min-w-0 bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_-12px_rgba(15,23,42,0.06)] divide-y divide-slate-100">
          <div className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-7 min-w-0 space-y-1.5">
                <label
                  htmlFor="project-title"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Scope Label
                </label>
                <input
                  id="project-title"
                  type="text"
                  value={quoteInputs.projectTitle}
                  onChange={(e) => onUpdateQuote({ projectTitle: e.target.value })}
                  placeholder="Project name"
                  className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 text-base sm:text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-teal-700"
                />
              </div>

              <div className="sm:col-span-5 min-w-0 space-y-1.5">
                <span className="block text-xs font-semibold text-slate-800">
                  Rate Basis
                </span>
                <div className="grid grid-cols-2 p-1 sm:p-0.5 bg-slate-100 rounded-md min-h-[44px] sm:min-h-[36px]">
                  {rateTierOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateQuote({ rateTier: opt.id })}
                      className={`px-2 text-xs sm:text-[11px] font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                        quoteInputs.rateTier === opt.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <InputControl
              id="base-hours"
              label="Base Hrs"
              value={quoteInputs.baseHours}
              min={4}
              max={240}
              step={2}
              suffix="hrs"
              onChange={(val) => onUpdateQuote({ baseHours: Math.max(1, val) })}
            />

            <div className="space-y-2">
              <InputControl
                id="revision-buffer"
                label="Revision Buffer %"
                value={quoteInputs.revisionBufferPct}
                min={0}
                max={50}
                step={1}
                suffix="%"
                rightMeta={`+${formatHours(quoteResult.revisionHours)}h`}
                onChange={(val) =>
                  onUpdateQuote({
                    revisionBufferPct: Math.min(100, Math.max(0, val)),
                  })
                }
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {[10, 15, 20, 25].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => onUpdateQuote({ revisionBufferPct: pct })}
                    className={`min-h-[44px] sm:min-h-[28px] px-3 sm:px-2 py-1 text-xs sm:text-[11px] font-mono font-medium rounded transition-colors cursor-pointer ${
                      quoteInputs.revisionBufferPct === pct
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Scope Limits & Rush */}
          <div className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="included-revisions"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Free Revisions
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease free revisions"
                    onClick={() =>
                      onUpdateQuote({
                        includedRevisions: Math.max(
                          0,
                          quoteInputs.includedRevisions - 1
                        ),
                      })
                    }
                    className="w-11 h-11 sm:w-8 sm:h-9 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono text-sm sm:text-xs cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    id="included-revisions"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={10}
                    value={quoteInputs.includedRevisions}
                    onChange={(e) =>
                      onUpdateQuote({
                        includedRevisions: Math.min(
                          10,
                          Math.max(0, Math.round(Number(e.target.value) || 0))
                        ),
                      })
                    }
                    className="no-spin w-14 sm:w-12 h-11 sm:h-9 text-center font-mono text-base sm:text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-md tabular-nums focus:outline-none focus:border-teal-700"
                  />
                  <button
                    type="button"
                    aria-label="Increase free revisions"
                    onClick={() =>
                      onUpdateQuote({
                        includedRevisions: Math.min(
                          10,
                          quoteInputs.includedRevisions + 1
                        ),
                      })
                    }
                    className="w-11 h-11 sm:w-8 sm:h-9 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono text-sm sm:text-xs cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="min-w-0 space-y-1.5">
                <label
                  htmlFor="overrun-rate"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Extra Rev Rate
                </label>
                <div className="flex items-center bg-slate-50 border border-slate-200 rounded-md px-2.5 min-h-[44px] sm:min-h-[36px] focus-within:border-teal-700 focus-within:bg-white">
                  <span className="text-sm sm:text-xs text-slate-400 mr-1 select-none">
                    {cfg.symbol}
                  </span>
                  <input
                    id="overrun-rate"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={Math.round(quoteResult.overrunHourlyRate)}
                    onChange={(e) =>
                      onUpdateQuote({
                        overrunMultiplier: null,
                        customOverrunRate: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="no-spin w-full text-right font-mono text-base sm:text-xs font-semibold text-slate-900 tabular-nums bg-transparent focus:outline-none"
                  />
                  <span className="text-xs sm:text-[11px] text-slate-500 ml-1 select-none">
                    /h
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { mult: 1.0, label: '1×' },
                  { mult: 1.25, label: '1.25×' },
                  { mult: 1.5, label: '1.5×' },
                ].map((opt) => (
                  <button
                    key={opt.mult}
                    type="button"
                    onClick={() => onUpdateQuote({ overrunMultiplier: opt.mult })}
                    className={`min-h-[44px] sm:min-h-[28px] px-3 sm:px-2 py-1 text-xs sm:text-[11px] font-mono font-medium rounded transition-colors cursor-pointer ${
                      quoteInputs.overrunMultiplier === opt.mult
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-pressed={quoteInputs.enableRushFee}
                onClick={() =>
                  onUpdateQuote({ enableRushFee: !quoteInputs.enableRushFee })
                }
                className={`min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  quoteInputs.enableRushFee
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Rush +{quoteInputs.rushFeePct}%
              </button>
            </div>

            {quoteInputs.enableRushFee && (
              <InputControl
                id="rush-fee-pct"
                label="Rush %"
                value={quoteInputs.rushFeePct}
                min={5}
                max={60}
                step={5}
                suffix="%"
                onChange={(val) =>
                  onUpdateQuote({ rushFeePct: Math.min(100, Math.max(0, val)) })
                }
              />
            )}
          </div>

          {/* Milestones */}
          <div className="p-4 sm:p-6 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">
                Milestones
              </span>
              {quoteResult.milestoneTotalPct !== 100 && (
                <span className="text-[11px] font-mono text-amber-700 tabular-nums">
                  Sum: {quoteResult.milestoneTotalPct}%
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(MILESTONE_PRESETS) as MilestonePresetId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleMilestonePreset(id)}
                  className={`min-h-[44px] sm:min-h-[28px] px-3 sm:px-2.5 py-1 text-xs sm:text-[11px] font-mono font-medium rounded transition-colors cursor-pointer ${
                    quoteInputs.milestonePreset === id
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {MILESTONE_PRESETS[id].label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {quoteInputs.milestones.map((m, idx) => (
                <div
                  key={m.id}
                  className="min-w-0 bg-slate-50 border border-slate-200/80 rounded-md px-3 sm:px-2 min-h-[44px] sm:min-h-[34px] flex items-center justify-between gap-2"
                >
                  <span className="text-xs sm:text-[11px] text-slate-600 truncate">
                    {m.label}
                  </span>
                  <div className="flex items-center shrink-0">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100}
                      aria-label={`${m.label} percentage`}
                      value={m.pct}
                      onChange={(e) =>
                        handleMilestonePctChange(idx, Number(e.target.value) || 0)
                      }
                      className="no-spin w-10 sm:w-8 text-right font-mono text-base sm:text-xs font-semibold text-slate-900 tabular-nums bg-transparent focus:outline-none"
                    />
                    <span className="text-xs sm:text-[11px] text-slate-500 ml-0.5">%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Clean Summary Output */}
        <div className="lg:col-span-7 min-w-0 lg:sticky lg:top-6 bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_-12px_rgba(15,23,42,0.06)] overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 sm:p-6 bg-slate-50/70 flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200/70">
              <div className="min-w-0">
                <span className="block text-[11px] font-semibold text-teal-800 mb-1">
                  Client-Ready Proposal
                </span>
                <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 break-words">
                  {quoteInputs.projectTitle.trim() || 'Fixed Project Quote'}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 font-mono tabular-nums">
                  <span>{formatHours(quoteResult.totalHours)}h total</span>
                  <span aria-hidden="true">·</span>
                  <span>~{quoteResult.estimatedDeliveryWeeks.toFixed(1)} wks</span>
                  <span aria-hidden="true">·</span>
                  <span>{quoteInputs.includedRevisions} free rev</span>
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <span className="block text-[11px] font-medium text-slate-500">
                  {hasGST ? 'Total (Incl. 18% GST)' : 'Fixed Quote'}
                </span>
                <span className="block font-mono text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 tabular-nums">
                  {formatMoney(quoteResult.totalClientQuote, currency)}
                </span>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-4 divide-y divide-slate-100 text-xs sm:text-sm">
              <div className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-slate-700">
                  Base ({formatHours(quoteResult.baseHours)}h ×{' '}
                  {formatMoney(quoteResult.hourlyRateUsed, currency)})
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatMoney(quoteResult.baseAmount, currency)}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-slate-700">
                  Revision Buffer (+{quoteInputs.revisionBufferPct}% ·{' '}
                  {formatHours(quoteResult.revisionHours)}h)
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatMoney(quoteResult.revisionAmount, currency)}
                </span>
              </div>

              {quoteInputs.enableRushFee && quoteResult.rushAmount > 0 && (
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-700">
                    Rush (+{quoteInputs.rushFeePct}%)
                  </span>
                  <span className="font-mono font-semibold text-amber-700 tabular-nums">
                    +{formatMoney(quoteResult.rushAmount, currency)}
                  </span>
                </div>
              )}

              {hasGST && (
                <>
                  <div className="py-2.5 flex items-center justify-between gap-4 text-slate-700">
                    <span>Subtotal</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatMoney(quoteResult.projectSubtotal, currency)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4 text-slate-700">
                    <span>GST (18%)</span>
                    <span className="font-mono font-semibold tabular-nums">
                      +{formatMoney(quoteResult.gstAmount, currency)}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Milestones & Scope Terms */}
            <div className="px-5 sm:px-6 pt-4 pb-5 border-t border-slate-100 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {quoteResult.milestoneBreakdown.map((m) => (
                  <div
                    key={m.id}
                    className="bg-slate-50/80 border border-slate-200/80 rounded-xl px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500">
                      <span className="font-medium">{m.label}</span>
                      <span className="font-mono tabular-nums">{m.pct}%</span>
                    </div>
                    <div className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatMoney(m.totalAmount, currency)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-mono tabular-nums">
                <span>
                  Extra rev / overrun:{' '}
                  <strong className="text-slate-900">
                    {formatMoney(quoteResult.overrunHourlyRate, currency)}/hr
                  </strong>
                </span>
                {hasFX && (
                  <span>
                    Net after {profile.crossBorderFeePct}% FX:{' '}
                    <strong className="text-slate-900">
                      {formatMoney(quoteResult.netProceedsToFreelancer, currency)}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* One-Click Copy Client Quote & Export */}
          <div className="no-print px-5 sm:px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="flex-1 min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/30"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Client Quote</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/30"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export .txt</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
