'use client';

import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { ECOSYSTEM_MODULES, PUNE_WARDS } from '@/data/siteContent';
import type { WardData } from '@/types/pulses';

type Risk = WardData['risk'];
type RiskFilter = 'all' | Risk;
type TabId = 'map' | 'architecture';
type FeedStatus = 'loading' | 'ready' | 'error';

interface AdjustedWard extends WardData {
  adjustedAqi: number;
  adjustedRisk: Risk;
}

interface WardFeed {
  wards: AdjustedWard[];
  summary: { multiplier: number; totalCases: number; avgAqi: number; highRiskCount: number };
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'map', label: 'Ward Pulse Map' },
  { id: 'architecture', label: 'Repository Architecture' },
];

const FILTERS: { value: RiskFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const RISK_COLOR: Record<Risk, string> = {
  high: 'var(--emergency)',
  medium: 'var(--amber)',
  low: 'var(--pulse)',
};

const RISK_LABEL: Record<Risk, string> = {
  high: 'High risk',
  medium: 'Medium risk',
  low: 'Low risk',
};

const FETCH_DEBOUNCE_MS = 120;

const INITIAL_FEED: WardFeed = {
  wards: PUNE_WARDS.map((ward) => ({ ...ward, adjustedAqi: ward.aqi, adjustedRisk: ward.risk })),
  summary: {
    multiplier: 1,
    totalCases: PUNE_WARDS.reduce((sum, ward) => sum + ward.reportedCases, 0),
    avgAqi: Math.round(PUNE_WARDS.reduce((sum, ward) => sum + ward.aqi, 0) / PUNE_WARDS.length),
    highRiskCount: PUNE_WARDS.filter((ward) => ward.risk === 'high').length,
  },
};

async function requestWards(
  multiplier: number,
  risk: RiskFilter,
  signal: AbortSignal,
): Promise<WardFeed> {
  const params = new URLSearchParams({ aqiMultiplier: multiplier.toFixed(1), risk });
  const response = await fetch(`/api/wards?${params}`, { signal });
  if (!response.ok) throw new Error(`Ward request failed (${response.status})`);
  const data = (await response.json()) as Partial<WardFeed>;
  if (!Array.isArray(data.wards) || !data.summary) throw new Error('Ward response was incomplete');
  return { wards: data.wards, summary: data.summary };
}

function CityTerrain() {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
      fill="none"
    >
      <g stroke="var(--obs-line)" strokeWidth="1" opacity="0.55">
        {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((step) => (
          <path
            key={step}
            d={`M${step} 0V100M0 ${step}H100`}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      <g stroke="var(--obs-line-strong)" strokeWidth="1" opacity="0.6">
        <path d="M0 38C8 34 13 40 12 48S6 60 0 62" vectorEffect="non-scaling-stroke" />
        <path d="M0 43C5 40 8 44 8 49S4 56 0 57" vectorEffect="non-scaling-stroke" />
        <path d="M26 100C30 88 40 90 47 91S66 86 72 100" vectorEffect="non-scaling-stroke" />
        <path d="M33 100C37 93 43 95 49 95S61 92 65 100" vectorEffect="non-scaling-stroke" />
        <path d="M76 0C78 9 86 13 100 12" vectorEffect="non-scaling-stroke" />
        <path d="M84 0C86 5 91 7 100 6" vectorEffect="non-scaling-stroke" />
      </g>
      <g stroke="#263a40" strokeLinecap="round">
        <path
          d="M0 12C14 8 22 15 32 14S44 22 52 31"
          strokeWidth="5"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M0 72C12 68 18 60 30 58S44 44 52 31"
          strokeWidth="5"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M52 31C60 36 66 37 74 38S90 46 100 44"
          strokeWidth="8"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}

function WardInspector({ ward }: { ward: AdjustedWard }) {
  const readings = [
    { term: 'Reported cases', value: String(ward.reportedCases) },
    { term: 'Weekly change', value: ward.trendDelta.replace(/\s*wk$/, '') },
    { term: 'Health centres (PHC)', value: String(ward.phcCount) },
  ];
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl font-bold">{ward.name}</h3>
          <p className="mt-1 text-sm text-[var(--obs-ink-muted)]">{ward.zone}</p>
        </div>
        <p
          className="mt-1.5 shrink-0 text-sm font-bold"
          style={{ color: RISK_COLOR[ward.adjustedRisk] }}
        >
          {RISK_LABEL[ward.adjustedRisk]}
        </p>
      </div>

      <p className="mt-6 flex items-baseline gap-3">
        <span className="font-mono-num text-6xl font-medium leading-none tracking-tight">
          {ward.adjustedAqi}
        </span>
        <span className="text-sm text-[var(--obs-ink-muted)]">
          adjusted AQI
          <span className="font-mono-num block">base {ward.aqi}</span>
        </span>
      </p>

      <dl className="mt-6 divide-y divide-[var(--obs-line)] border-y border-[var(--obs-line)]">
        {readings.map((reading) => (
          <div key={reading.term} className="flex justify-between gap-4 py-3">
            <dt className="text-sm text-[var(--obs-ink-muted)]">{reading.term}</dt>
            <dd className="font-mono-num text-sm font-medium">{reading.value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-5 text-sm font-bold">{ward.dominantSignal}</p>
      <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--obs-ink-muted)]">
        {ward.advisory}
      </p>
    </div>
  );
}

function WardPulseMap() {
  const [multiplier, setMultiplier] = useState(1);
  const [filter, setFilter] = useState<RiskFilter>('all');
  const [selectedId, setSelectedId] = useState('w2');
  const [feed, setFeed] = useState<WardFeed>(INITIAL_FEED);
  const [status, setStatus] = useState<FeedStatus>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    const timer = setTimeout(() => {
      requestWards(multiplier, filter, controller.signal).then(
        (next) => {
          if (controller.signal.aborted) return;
          setFeed(next);
          setStatus('ready');
        },
        () => {
          if (!controller.signal.aborted) setStatus('error');
        },
      );
    }, FETCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [multiplier, filter, attempt]);

  const { wards, summary } = feed;
  const selected = wards.find((ward) => ward.id === selectedId) ?? wards[0];
  const visibleIds = new Set(wards.map((ward) => ward.id));

  return (
    <div>
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="aqi-multiplier" className="text-sm font-bold">
              AQI stress multiplier
            </label>
            <output htmlFor="aqi-multiplier" className="font-mono-num text-lg font-medium">
              {multiplier.toFixed(1)}×
            </output>
          </div>
          <input
            id="aqi-multiplier"
            type="range"
            min={0.7}
            max={1.5}
            step={0.1}
            value={multiplier}
            aria-valuetext={`${multiplier.toFixed(1)} times`}
            onChange={(event) => setMultiplier(Number(event.target.value))}
            className="h-11 w-full cursor-pointer accent-[var(--pulse)]"
          />
          <div
            aria-hidden="true"
            className="font-mono-num flex justify-between text-xs text-[var(--obs-ink-muted)]"
          >
            <span>0.7×</span>
            <span>1.5×</span>
          </div>
        </div>

        <fieldset className="min-w-0">
          <legend className="text-sm font-bold">Risk level</legend>
          <div className="mt-2 flex border-b border-[var(--obs-line)]">
            {FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
                className={`-mb-px min-h-[44px] flex-1 border-b-2 px-2 text-sm font-semibold transition-colors duration-150 ${
                  filter === option.value
                    ? 'border-[var(--pulse)] text-[var(--obs-ink)]'
                    : 'border-transparent text-[var(--obs-ink-muted)] hover:text-[var(--obs-ink)]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-8">
          <div
            role="group"
            aria-label="Pune ward map"
            className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-[#a7f3d0] bg-[#ecfdf5] sm:aspect-[16/10]"
          >
            <CityTerrain />
            <p
              aria-hidden="true"
              className="font-editorial absolute left-[83%] top-[33%] text-base leading-none text-[var(--obs-ink-muted)]"
            >
              Mula-Mutha
            </p>

            {PUNE_WARDS.filter((ward) => !visibleIds.has(ward.id)).map((ward) => (
              <span
                key={ward.id}
                aria-hidden="true"
                className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--obs-line-strong)]"
                style={{ left: `${ward.x}%`, top: `${ward.y}%` }}
              />
            ))}

            {wards.map((ward) => {
              const isSelected = ward.id === selected?.id;
              return (
                <button
                  key={ward.id}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${ward.name}, AQI ${ward.adjustedAqi}, ${RISK_LABEL[ward.adjustedRisk]}`}
                  onClick={() => setSelectedId(ward.id)}
                  className={`absolute flex min-h-[44px] min-w-[44px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-md border px-1 transition-colors duration-150 sm:px-2 ${
                    isSelected
                      ? 'border-[var(--obs-ink)] bg-[var(--obs-2)]'
                      : 'border-transparent hover:border-[var(--obs-line-strong)] hover:bg-[var(--obs-1)]'
                  }`}
                  style={{ left: `${ward.x}%`, top: `${ward.y}%` }}
                >
                  <span className="font-mono-num flex items-center gap-1.5 text-sm font-semibold leading-tight">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: RISK_COLOR[ward.adjustedRisk] }}
                    />
                    {ward.adjustedAqi}
                  </span>
                  <span className="whitespace-nowrap text-xs leading-tight">{ward.name}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px] text-[var(--obs-ink-muted)]">
            <p className="font-mono-num">
              City average AQI {summary.avgAqi} · {summary.totalCases} cases ·{' '}
              {summary.highRiskCount} high-risk wards
            </p>
            <p role="status">
              {status === 'loading' && 'Updating…'}
              {status === 'ready' && `Readings at ${summary.multiplier.toFixed(1)}×`}
              {status === 'error' &&
                `Update failed. Showing readings at ${summary.multiplier.toFixed(1)}×.`}
            </p>
          </div>
          {status === 'error' && (
            <button
              type="button"
              onClick={() => setAttempt((count) => count + 1)}
              className="mt-2 min-h-[44px] text-sm font-semibold text-[var(--pulse)] underline underline-offset-4 hover:text-[var(--obs-ink)]"
            >
              Retry ward update
            </button>
          )}
        </div>

        <aside aria-label="Ward details" className="min-w-0 lg:col-span-4">
          <p className="font-mono-num mb-6 border-b border-[var(--obs-line)] pb-3 text-xs text-[var(--amber)]">
            SIMULATED · Pune Ward Feed
          </p>
          {selected ? (
            <WardInspector ward={selected} />
          ) : (
            <div>
              <h3 className="font-display text-2xl font-bold">No wards at this level</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--obs-ink-muted)]">
                No ward is rated {filter} risk at {summary.multiplier.toFixed(1)}×. Move the slider or
                show every ward.
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="mt-4 min-h-[44px] text-sm font-semibold text-[var(--pulse)] underline underline-offset-4 hover:text-[var(--obs-ink)]"
              >
                Show all wards
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function SystemRail() {
  const [openId, setOpenId] = useState<string | null>(ECOSYSTEM_MODULES[0].id);

  return (
    <ul className="divide-y divide-[var(--obs-line)] border-y border-[var(--obs-line)]">
      {ECOSYSTEM_MODULES.map((module) => {
        const isOpen = module.id === openId;
        return (
          <li key={module.id}>
            <h3 className="font-body tracking-normal">
              <button
                type="button"
                id={`module-${module.id}-trigger`}
                aria-expanded={isOpen}
                aria-controls={`module-${module.id}-panel`}
                onClick={() => setOpenId(isOpen ? null : module.id)}
                className="group grid min-h-[72px] w-full grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-5 text-left lg:grid-cols-12"
              >
                <span
                  className={`font-mono-num text-sm transition-colors duration-150 group-hover:text-[var(--pulse)] lg:col-span-3 ${
                    isOpen ? 'text-[var(--pulse)]' : 'text-[var(--obs-ink-muted)]'
                  }`}
                >
                  {module.repoPath}
                </span>
                <span className="font-display col-start-1 text-xl font-bold leading-tight tracking-[-0.02em] md:text-2xl lg:col-span-8 lg:col-start-4">
                  {module.title}
                </span>
                <Plus
                  aria-hidden="true"
                  className={`col-start-2 row-span-2 row-start-1 h-5 w-5 justify-self-end text-[var(--obs-ink-muted)] transition-transform duration-200 lg:col-start-12 lg:row-span-1 ${
                    isOpen ? 'rotate-45' : ''
                  }`}
                />
              </button>
            </h3>

            <div
              id={`module-${module.id}-panel`}
              role="region"
              aria-labelledby={`module-${module.id}-trigger`}
              hidden={!isOpen}
              className="pb-10"
            >
              <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-6">
                <dl className="space-y-4 text-sm lg:col-span-3">
                  <div>
                    <dt className="text-[var(--obs-ink-muted)]">Runs on</dt>
                    <dd className="mt-1 leading-relaxed">{module.runtime}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--obs-ink-muted)]">Ports and targets</dt>
                    <dd className="font-mono-num mt-1 leading-relaxed">{module.portInfo}</dd>
                  </div>
                </dl>
                <div className="min-w-0 lg:col-span-9">
                  <p className="max-w-[68ch] text-base leading-relaxed text-[var(--obs-ink-muted)]">
                    {module.summary}
                  </p>
                  <ol
                    aria-label={`${module.title} pipeline`}
                    className="mt-6 flex flex-wrap gap-x-3 gap-y-2 text-[15px] font-semibold"
                  >
                    {module.architectureLine.split('→').map((step, index) => (
                      <li key={step} className="flex gap-3">
                        {index > 0 && (
                          <span aria-hidden="true" className="text-[var(--pulse)]">
                            →
                          </span>
                        )}
                        {step.trim()}
                      </li>
                    ))}
                  </ol>
                  <ul className="mt-7 grid gap-x-10 border-t border-[var(--obs-line)] md:grid-cols-2">
                    {module.capabilities.map((capability) => (
                      <li
                        key={capability}
                        className="border-b border-[var(--obs-line)] py-3 text-sm leading-relaxed"
                      >
                        {capability}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CityAndSystem() {
  const [activeTab, setActiveTab] = useState<TabId>('map');
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  function handleTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const current = TABS.findIndex((tab) => tab.id === activeTab);
    const targets: Record<string, number> = {
      ArrowRight: (current + 1) % TABS.length,
      ArrowLeft: (current - 1 + TABS.length) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const { id } = TABS[target];
    setActiveTab(id);
    tabRefs.current[id]?.focus();
  }

  return (
    <section
      id="system"
      aria-labelledby="system-heading"
      className="font-body border-y border-[var(--obs-line)] bg-[var(--obs-1)] py-20 text-[var(--obs-ink)] md:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <h2
            id="system-heading"
            className="font-display text-[2.4rem] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-5xl lg:text-6xl"
          >
            One nervous system,
            <br />
            <span className="font-editorial text-[var(--pulse)]">five modules.</span>
          </h2>
          <div
            role="tablist"
            aria-label="City and system views"
            onKeyDown={handleTabKey}
            className="flex w-full shrink-0 border border-[var(--obs-line-strong)] sm:w-auto"
          >
            {TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  ref={(node) => {
                    tabRefs.current[tab.id] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`system-tab-${tab.id}`}
                  aria-selected={isActive}
                  aria-controls={`system-panel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[48px] flex-1 px-3 text-sm font-bold transition-colors duration-150 sm:flex-none sm:px-6 ${
                    isActive
                      ? 'bg-[var(--obs-ink)] text-[var(--obs-0)]'
                      : 'text-[var(--obs-ink-muted)] hover:bg-[var(--obs-2)] hover:text-[var(--obs-ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          role="tabpanel"
          id="system-panel-map"
          aria-labelledby="system-tab-map"
          hidden={activeTab !== 'map'}
          className="mt-12 md:mt-16"
        >
          <WardPulseMap />
        </div>
        <div
          role="tabpanel"
          id="system-panel-architecture"
          aria-labelledby="system-tab-architecture"
          hidden={activeTab !== 'architecture'}
          className="mt-12 md:mt-16"
        >
          <SystemRail />
        </div>
      </div>
    </section>
  );
}
