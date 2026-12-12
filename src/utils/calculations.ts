import {
  CURRENCY_CONFIGS,
  CurrencyCode,
  ExpenseBreakdown,
  ProjectQuoteInputs,
  RegionProfile,
} from '../types/calculator';

export interface RateCalculationResult {
  annualTakeHome: number;
  annualExpenses: number;
  taxAndBufferAmount: number;
  effectiveBufferPct: number;
  annualRevenueTarget: number;
  monthlyRevenueTarget: number;
  weeklyRevenueTarget: number;
  workingWeeks: number;
  annualBillableHours: number;
  nonBillableHoursPerWeek: number;
  billableSharePct: number;
  billablePct: number;
  nonBillablePct: number;
  netHourlyRate: number;
  preGstHourlyRate: number;
  targetHourlyRate: number; // +20% anchor
  fxFeePerHour: number;
  gstPerHour: number;
  clientHourlyRate: number;
  clientTargetHourlyRate: number;
  netDayRate: number;
  preGstDayRate: number;
  clientDayRate: number;
  presumptive44ADATaxableIncome: number;
  scenarios: Array<{
    hoursPerWeek: number;
    annualHours: number;
    netHourlyRate: number;
    preGstHourlyRate: number;
    clientHourlyRate: number;
    dayRate: number;
    isCurrent: boolean;
  }>;
}

export interface ProjectQuoteResult {
  baseHours: number;
  revisionHours: number;
  totalHours: number;
  hourlyRateUsed: number;
  overrunHourlyRate: number;
  baseAmount: number;
  revisionAmount: number;
  subtotalBeforeRush: number;
  rushAmount: number;
  projectSubtotal: number;
  gstAmount: number;
  totalClientQuote: number;
  estimatedFxFeeAbsorbed: number;
  netProceedsToFreelancer: number;
  effectiveBlendedHourly: number;
  estimatedDeliveryWeeks: number;
  milestoneBreakdown: Array<{
    id: string;
    label: string;
    pct: number;
    subtotalAmount: number;
    gstAmount: number;
    totalAmount: number;
  }>;
  milestoneTotalPct: number;
}

export function sumExpenseBreakdown(breakdown: ExpenseBreakdown): number {
  return (
    Math.max(0, breakdown.tools) +
    Math.max(0, breakdown.gear) +
    Math.max(0, breakdown.space) +
    Math.max(0, breakdown.taxLegal) +
    Math.max(0, breakdown.growth)
  );
}

export function calculateRates(
  profile: RegionProfile,
  currency: CurrencyCode
): RateCalculationResult {
  const safeIncome = Math.max(0, profile.desiredTakeHome);
  const safeExpenses = profile.useExpenseBreakdown
    ? sumExpenseBreakdown(profile.expenseBreakdown)
    : Math.max(0, profile.annualExpenses);
  const safeBufferPct = Math.min(75, Math.max(0, profile.taxAndBufferPct));
  const extraPlatformPct =
    currency === 'USD' && profile.enablePlatformBuffer
      ? Math.max(0, profile.platformBufferPct)
      : 0;
  const effectiveBufferPct = Math.min(75, safeBufferPct + extraPlatformPct);
  const safeOffWeeks = Math.min(35, Math.max(0, profile.offWeeks));
  const workingWeeks = Math.max(1, 52 - safeOffWeeks);
  const safeBillableHours = Math.min(40, Math.max(10, profile.billableHoursPerWeek));
  const safeTotalWeekly = Math.max(safeBillableHours, profile.totalWeeklyHours);

  // Target = (I + E) / (1 - B / 100)
  const denominator = 1 - effectiveBufferPct / 100;
  const annualRevenueTarget = (safeIncome + safeExpenses) / denominator;
  const taxAndBufferAmount = annualRevenueTarget - (safeIncome + safeExpenses);

  // Billable Hrs/Yr = (52 - offWeeks) * Billable Hrs/Wk
  const annualBillableHours = workingWeeks * safeBillableHours;
  const nonBillableHoursPerWeek = Math.max(0, safeTotalWeekly - safeBillableHours);
  const billableSharePct = safeTotalWeekly > 0 ? (safeBillableHours / safeTotalWeekly) * 100 : 100;
  const billablePct = Math.round(billableSharePct);
  const nonBillablePct = 100 - billablePct;

  // Min Viable Hourly Rate = Target / Billable Hrs/Yr
  const netHourlyRate = annualRevenueTarget / annualBillableHours;
  const monthlyRevenueTarget = annualRevenueTarget / 12;
  const weeklyRevenueTarget = annualRevenueTarget / workingWeeks;

  // Cross-border FX / Gateway fee gross-up
  const fxPct = profile.enableCrossBorderFee
    ? Math.min(20, Math.max(0, profile.crossBorderFeePct))
    : 0;
  const preGstHourlyRate = fxPct > 0 ? netHourlyRate / (1 - fxPct / 100) : netHourlyRate;
  const fxFeePerHour = preGstHourlyRate - netHourlyRate;

  // Target Rate (+20% anchor)
  const targetHourlyRate = preGstHourlyRate * 1.2;

  // INR 18% GST extra
  const applyGST = currency === 'INR' && profile.enableGST;
  const gstPerHour = applyGST ? preGstHourlyRate * 0.18 : 0;
  const clientHourlyRate = preGstHourlyRate + gstPerHour;
  const clientTargetHourlyRate = applyGST ? targetHourlyRate * 1.18 : targetHourlyRate;

  const netDayRate = netHourlyRate * 8;
  const preGstDayRate = preGstHourlyRate * 8;
  const clientDayRate = clientHourlyRate * 8;

  // Section 44ADA: 50% presumptive taxable income reference
  const presumptive44ADATaxableIncome = annualRevenueTarget * 0.5;

  // Utilization scenarios: 20h / 25h / 30h
  const scenarioHours = [20, 25, 30];
  const scenarios = scenarioHours.map((hrs) => {
    const annHrs = workingWeeks * hrs;
    const nHourly = annualRevenueTarget / annHrs;
    const pGstHourly = fxPct > 0 ? nHourly / (1 - fxPct / 100) : nHourly;
    const cHourly = applyGST ? pGstHourly * 1.18 : pGstHourly;
    return {
      hoursPerWeek: hrs,
      annualHours: annHrs,
      netHourlyRate: nHourly,
      preGstHourlyRate: pGstHourly,
      clientHourlyRate: cHourly,
      dayRate: pGstHourly * 8,
      isCurrent: safeBillableHours === hrs,
    };
  });

  return {
    annualTakeHome: safeIncome,
    annualExpenses: safeExpenses,
    taxAndBufferAmount,
    effectiveBufferPct,
    annualRevenueTarget,
    monthlyRevenueTarget,
    weeklyRevenueTarget,
    workingWeeks,
    annualBillableHours,
    nonBillableHoursPerWeek,
    billableSharePct,
    billablePct,
    nonBillablePct,
    netHourlyRate,
    preGstHourlyRate,
    targetHourlyRate,
    fxFeePerHour,
    gstPerHour,
    clientHourlyRate,
    clientTargetHourlyRate,
    netDayRate,
    preGstDayRate,
    clientDayRate,
    presumptive44ADATaxableIncome,
    scenarios,
  };
}

export function calculateProjectQuote(
  quote: ProjectQuoteInputs,
  rates: RateCalculationResult,
  profile: RegionProfile,
  currency: CurrencyCode
): ProjectQuoteResult {
  const baseHours = Math.max(1, quote.baseHours);
  const revisionPct = Math.max(0, quote.revisionBufferPct);
  const rushPct = quote.enableRushFee ? Math.max(0, quote.rushFeePct) : 0;

  const revisionHours = baseHours * (revisionPct / 100);
  const totalHours = baseHours + revisionHours;

  const hourlyRateUsed =
    quote.rateTier === 'target' ? rates.targetHourlyRate : rates.preGstHourlyRate;

  const overrunHourlyRate =
    quote.overrunMultiplier !== null
      ? hourlyRateUsed * quote.overrunMultiplier
      : Math.max(0, quote.customOverrunRate);

  const baseAmount = baseHours * hourlyRateUsed;
  const revisionAmount = revisionHours * hourlyRateUsed;
  const subtotalBeforeRush = baseAmount + revisionAmount;
  const rushAmount = subtotalBeforeRush * (rushPct / 100);
  const projectSubtotal = subtotalBeforeRush + rushAmount;

  const applyGST = currency === 'INR' && profile.enableGST;
  const gstAmount = applyGST ? projectSubtotal * 0.18 : 0;
  const totalClientQuote = projectSubtotal + gstAmount;

  const fxPct = profile.enableCrossBorderFee
    ? Math.min(20, Math.max(0, profile.crossBorderFeePct))
    : 0;
  const estimatedFxFeeAbsorbed = projectSubtotal * (fxPct / 100);
  const netProceedsToFreelancer = projectSubtotal - estimatedFxFeeAbsorbed;

  const effectiveBlendedHourly = totalHours > 0 ? projectSubtotal / totalHours : 0;
  const estimatedDeliveryWeeks =
    profile.billableHoursPerWeek > 0 ? totalHours / profile.billableHoursPerWeek : 0;

  const milestoneBreakdown = quote.milestones.map((m) => {
    const share = Math.max(0, m.pct) / 100;
    const sub = projectSubtotal * share;
    const gst = gstAmount * share;
    return {
      id: m.id,
      label: m.label,
      pct: m.pct,
      subtotalAmount: sub,
      gstAmount: gst,
      totalAmount: sub + gst,
    };
  });

  const milestoneTotalPct = quote.milestones.reduce((acc, m) => acc + (m.pct || 0), 0);

  return {
    baseHours,
    revisionHours,
    totalHours,
    hourlyRateUsed,
    overrunHourlyRate,
    baseAmount,
    revisionAmount,
    subtotalBeforeRush,
    rushAmount,
    projectSubtotal,
    gstAmount,
    totalClientQuote,
    estimatedFxFeeAbsorbed,
    netProceedsToFreelancer,
    effectiveBlendedHourly,
    estimatedDeliveryWeeks,
    milestoneBreakdown,
    milestoneTotalPct,
  };
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  options?: { decimals?: number; compact?: boolean }
): string {
  const config = CURRENCY_CONFIGS[currency];
  const decimals = options?.decimals ?? 0;

  if (!Number.isFinite(amount)) {
    return `${config.symbol}0`;
  }

  return new Intl.NumberFormat(config.locale, {
    style: 'currency',
    currency: config.code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    notation: options?.compact ? 'compact' : 'standard',
  }).format(amount);
}

export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
