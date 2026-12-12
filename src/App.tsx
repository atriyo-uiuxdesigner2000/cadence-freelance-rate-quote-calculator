import { useEffect, useMemo, useState } from 'react';
import { ProjectQuoteSection } from './components/ProjectQuoteSection';
import { RateCalculatorSection } from './components/RateCalculatorSection';
import {
  CURRENCY_CONFIGS,
  CalculatorState,
  CurrencyCode,
  DEFAULT_CALCULATOR_STATE,
  ProjectQuoteInputs,
  RegionProfile,
} from './types/calculator';
import {
  calculateProjectQuote,
  calculateRates,
} from './utils/calculations';

const STORAGE_KEY = 'cadence_rate_calculator_v2';

function loadInitialState(): CalculatorState {
  if (typeof window === 'undefined') {
    return DEFAULT_CALCULATOR_STATE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CALCULATOR_STATE;
    const parsed = JSON.parse(raw) as Partial<CalculatorState>;
    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_CALCULATOR_STATE;
    }
    const currency: CurrencyCode = parsed.currency === 'INR' ? 'INR' : 'USD';
    const usdSaved = parsed.profiles?.USD;
    const inrSaved = parsed.profiles?.INR;
    const quoteSaved = parsed.quote;

    return {
      currency,
      profiles: {
        USD: {
          ...DEFAULT_CALCULATOR_STATE.profiles.USD,
          ...(usdSaved ?? {}),
          expenseBreakdown: {
            ...DEFAULT_CALCULATOR_STATE.profiles.USD.expenseBreakdown,
            ...(usdSaved?.expenseBreakdown ?? {}),
          },
        },
        INR: {
          ...DEFAULT_CALCULATOR_STATE.profiles.INR,
          ...(inrSaved ?? {}),
          expenseBreakdown: {
            ...DEFAULT_CALCULATOR_STATE.profiles.INR.expenseBreakdown,
            ...(inrSaved?.expenseBreakdown ?? {}),
          },
        },
      },
      quote: {
        ...DEFAULT_CALCULATOR_STATE.quote,
        ...(quoteSaved ?? {}),
        milestones:
          Array.isArray(quoteSaved?.milestones) && quoteSaved.milestones.length > 0
            ? quoteSaved.milestones
            : DEFAULT_CALCULATOR_STATE.quote.milestones,
      },
    };
  } catch {
    return DEFAULT_CALCULATOR_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<CalculatorState>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [state]);

  const activeCurrency = state.currency;
  const activeProfile = state.profiles[activeCurrency];

  const rates = useMemo(
    () => calculateRates(activeProfile, activeCurrency),
    [activeProfile, activeCurrency]
  );

  const quoteResult = useMemo(
    () => calculateProjectQuote(state.quote, rates, activeProfile, activeCurrency),
    [state.quote, rates, activeProfile, activeCurrency]
  );

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    setState((prev) => ({
      ...prev,
      currency: nextCurrency,
    }));
  };

  const handleUpdateProfile = (patch: Partial<RegionProfile>) => {
    setState((prev) => ({
      ...prev,
      profiles: {
        ...prev.profiles,
        [prev.currency]: {
          ...prev.profiles[prev.currency],
          ...patch,
        },
      },
    }));
  };

  const handleUpdateQuote = (patch: Partial<ProjectQuoteInputs>) => {
    setState((prev) => ({
      ...prev,
      quote: {
        ...prev.quote,
        ...patch,
      },
    }));
  };

  const handleResetDefaults = () => {
    setState((prev) => ({
      ...prev,
      profiles: {
        ...prev.profiles,
        [prev.currency]: DEFAULT_CALCULATOR_STATE.profiles[prev.currency],
      },
      quote: DEFAULT_CALCULATOR_STATE.quote,
    }));
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 flex flex-col overflow-x-hidden">
      {/* Top Bar: Strict 3-Zone Contract */}
      <header className="no-print bg-white border-b border-slate-200/90 pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#rate-calculator"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('rate-calculator');
            }}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Cadence
          </a>

          <nav
            aria-label="Calculator sections"
            className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-600"
          >
            <a
              href="#rate-calculator"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('rate-calculator');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Rates
            </a>
            <a
              href="#utilization-scenarios"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('utilization-scenarios');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Utilization
            </a>
            <a
              href="#project-quote"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('project-quote');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Project Quote
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="min-h-[44px] sm:min-h-[34px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-[max(2rem,env(safe-area-inset-bottom))] space-y-6 sm:space-y-8">
        {/* Compact Workspace Title & Region Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 text-balance">
              Freelance Hourly & Project Rate Calculator
            </h1>
          </div>

          <div
            role="group"
            aria-label="Currency selector"
            className="no-print inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto shrink-0"
          >
            {(['USD', 'INR'] as CurrencyCode[]).map((code) => {
              const isSelected = activeCurrency === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleCurrencyChange(code)}
                  aria-pressed={isSelected}
                  className={`min-h-[44px] sm:min-h-[34px] px-4 sm:px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {CURRENCY_CONFIGS[code].label}
                </button>
              );
            })}
          </div>
        </div>

        <RateCalculatorSection
          currency={activeCurrency}
          profile={activeProfile}
          rates={rates}
          onUpdateProfile={handleUpdateProfile}
        />

        <ProjectQuoteSection
          currency={activeCurrency}
          profile={activeProfile}
          rates={rates}
          quoteInputs={state.quote}
          quoteResult={quoteResult}
          onUpdateQuote={handleUpdateQuote}
        />
      </main>
    </div>
  );
}
