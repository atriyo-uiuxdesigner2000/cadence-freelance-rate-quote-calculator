export type CurrencyCode = 'USD' | 'INR';

export type RateTier = 'min' | 'target';

export type MilestonePresetId = '40-30-30' | '50-50' | '50-25-25' | '100';

export interface ExpenseBreakdown {
  tools: number;
  gear: number;
  space: number;
  taxLegal: number;
  growth: number;
}

export interface RegionProfile {
  desiredTakeHome: number;
  annualExpenses: number;
  useExpenseBreakdown: boolean;
  expenseBreakdown: ExpenseBreakdown;
  taxAndBufferPct: number;
  offWeeks: number;
  billableHoursPerWeek: number;
  totalWeeklyHours: number;
  enable44ADA: boolean;
  enableGST: boolean;
  enableCrossBorderFee: boolean;
  crossBorderFeePct: number;
  enablePlatformBuffer: boolean;
  platformBufferPct: number;
}

export interface PaymentMilestone {
  id: string;
  label: string;
  pct: number;
}

export interface ProjectQuoteInputs {
  projectTitle: string;
  rateTier: RateTier;
  baseHours: number;
  revisionBufferPct: number;
  includedRevisions: number;
  overrunMultiplier: number | null;
  customOverrunRate: number;
  enableRushFee: boolean;
  rushFeePct: number;
  milestonePreset: MilestonePresetId | 'custom';
  milestones: PaymentMilestone[];
}

export interface CalculatorState {
  currency: CurrencyCode;
  profiles: Record<CurrencyCode, RegionProfile>;
  quote: ProjectQuoteInputs;
}

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  label: string;
  incomeRange: { min: number; max: number; step: number };
  expenseRange: { min: number; max: number; step: number };
}

export const CURRENCY_CONFIGS: Record<CurrencyCode, CurrencyConfig> = {
  USD: {
    code: 'USD',
    symbol: '$',
    locale: 'en-US',
    label: 'USD ($)',
    incomeRange: { min: 20000, max: 350000, step: 2500 },
    expenseRange: { min: 0, max: 50000, step: 500 },
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    label: 'INR (₹)',
    incomeRange: { min: 400000, max: 10000000, step: 50000 },
    expenseRange: { min: 0, max: 1500000, step: 10000 },
  },
};

export const EXPENSE_CATEGORY_META: Array<{
  key: keyof ExpenseBreakdown;
  label: string;
}> = [
  { key: 'tools', label: 'Tools' },
  { key: 'gear', label: 'Gear' },
  { key: 'space', label: 'Space' },
  { key: 'taxLegal', label: 'Tax/Legal' },
  { key: 'growth', label: 'Growth' },
];

export const EXPENSE_PRESETS: Record<
  CurrencyCode,
  Array<{ id: string; label: string; breakdown: ExpenseBreakdown }>
> = {
  USD: [
    {
      id: 'lean',
      label: 'Lean',
      breakdown: { tools: 1200, gear: 800, space: 600, taxLegal: 400, growth: 200 },
    },
    {
      id: 'standard',
      label: 'Standard',
      breakdown: { tools: 1800, gear: 1200, space: 1500, taxLegal: 900, growth: 600 },
    },
    {
      id: 'studio',
      label: 'Studio',
      breakdown: { tools: 3000, gear: 2400, space: 3600, taxLegal: 1800, growth: 1200 },
    },
  ],
  INR: [
    {
      id: 'lean',
      label: 'Lean',
      breakdown: { tools: 24000, gear: 25000, space: 18000, taxLegal: 15000, growth: 8000 },
    },
    {
      id: 'standard',
      label: 'Standard',
      breakdown: { tools: 42000, gear: 45000, space: 48000, taxLegal: 25000, growth: 20000 },
    },
    {
      id: 'studio',
      label: 'Studio',
      breakdown: { tools: 72000, gear: 80000, space: 120000, taxLegal: 48000, growth: 40000 },
    },
  ],
};

export const MILESTONE_PRESETS: Record<
  MilestonePresetId,
  { label: string; milestones: PaymentMilestone[] }
> = {
  '40-30-30': {
    label: '40/30/30',
    milestones: [
      { id: 'm1', label: 'Deposit', pct: 40 },
      { id: 'm2', label: 'Midpoint', pct: 30 },
      { id: 'm3', label: 'Final', pct: 30 },
    ],
  },
  '50-50': {
    label: '50/50',
    milestones: [
      { id: 'm1', label: 'Deposit', pct: 50 },
      { id: 'm2', label: 'Final', pct: 50 },
    ],
  },
  '50-25-25': {
    label: '50/25/25',
    milestones: [
      { id: 'm1', label: 'Deposit', pct: 50 },
      { id: 'm2', label: 'Midpoint', pct: 25 },
      { id: 'm3', label: 'Final', pct: 25 },
    ],
  },
  '100': {
    label: '100%',
    milestones: [{ id: 'm1', label: 'Upfront', pct: 100 }],
  },
};

export const DEFAULT_CALCULATOR_STATE: CalculatorState = {
  currency: 'USD',
  profiles: {
    USD: {
      desiredTakeHome: 90000,
      annualExpenses: 6000,
      useExpenseBreakdown: true,
      expenseBreakdown: {
        tools: 1800,
        gear: 1200,
        space: 1500,
        taxLegal: 900,
        growth: 600,
      },
      taxAndBufferPct: 28,
      offWeeks: 6,
      billableHoursPerWeek: 25,
      totalWeeklyHours: 40,
      enable44ADA: false,
      enableGST: false,
      enableCrossBorderFee: false,
      crossBorderFeePct: 2.5,
      enablePlatformBuffer: false,
      platformBufferPct: 5,
    },
    INR: {
      desiredTakeHome: 1800000,
      annualExpenses: 180000,
      useExpenseBreakdown: true,
      expenseBreakdown: {
        tools: 42000,
        gear: 45000,
        space: 48000,
        taxLegal: 25000,
        growth: 20000,
      },
      taxAndBufferPct: 20,
      offWeeks: 6,
      billableHoursPerWeek: 25,
      totalWeeklyHours: 40,
      enable44ADA: true,
      enableGST: false,
      enableCrossBorderFee: false,
      crossBorderFeePct: 3,
      enablePlatformBuffer: false,
      platformBufferPct: 5,
    },
  },
  quote: {
    projectTitle: 'Product Design Sprint',
    rateTier: 'target',
    baseHours: 40,
    revisionBufferPct: 15,
    includedRevisions: 2,
    overrunMultiplier: 1.25,
    customOverrunRate: 125,
    enableRushFee: false,
    rushFeePct: 25,
    milestonePreset: '40-30-30',
    milestones: MILESTONE_PRESETS['40-30-30'].milestones,
  },
};
