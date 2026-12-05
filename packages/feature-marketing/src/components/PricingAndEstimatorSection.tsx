import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TIER_DEFINITIONS, TierDefinition } from '../data/landingContent';
import { useStripePrices } from '../hooks/useStripePrices';
import { PaidTierCode } from '../data/stripePricing';

export function PricingAndEstimatorSection() {
  const [selectedCode, setSelectedCode] = useState<TierDefinition['code']>('STARTER');
  const [remoteFreeOverride, setRemoteFreeOverride] = useState<boolean>(false);
  const [projectedVolume, setProjectedVolume] = useState<number>(1150);
  const { loading, error, prices, retry } = useStripePrices();

  const freeCap = remoteFreeOverride ? 500 : 250;

  const tiers = TIER_DEFINITIONS.map((tier) =>
    tier.code === 'INDIVIDUAL' ? { ...tier, defaultQuota: freeCap } : tier
  );

  const currentTier = tiers.find((t) => t.code === selectedCode) ?? tiers[1];
  const isPermanent = currentTier.billing === 'permanent';

  const getTierPriceLabel = (tier: TierDefinition): string => {
    if (tier.code === 'INDIVIDUAL') return '£0';
    if (loading) return 'Loading...';
    const quote = prices[tier.code as PaidTierCode];
    if (quote?.formattedPrice) return quote.formattedPrice;
    return 'Stripe Error';
  };

  const getTierCycleLabel = (tier: TierDefinition): string => {
    if (tier.code === 'INDIVIDUAL') return '/ permanent';
    if (loading) return '/ fetching Stripe';
    const quote = prices[tier.code as PaidTierCode];
    return quote ? '/ month' : '/ unconfigured';
  };

  const pct = Math.min(100, Math.round((projectedVolume / Math.max(1, currentTier.defaultQuota)) * 100));
  const delta = currentTier.defaultQuota - projectedVolume;

  const recommendedPlan =
    projectedVolume <= freeCap
      ? 'INDIVIDUAL (FREE)'
      : projectedVolume <= 1500
      ? 'STARTER'
      : projectedVolume <= 7500
      ? 'PRO'
      : 'AGENCY';

  const summaryPriceDisplay =
    currentTier.code === 'INDIVIDUAL'
      ? '£0 / permanent'
      : loading
      ? 'Loading from Stripe...'
      : prices[currentTier.code as PaidTierCode]?.formattedPrice ?? 'Unavailable (Stripe error)';

  return (
    <section id="pricing" className="py-16 sm:py-20 border-b border-slate-200 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-6">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-2">Plans &amp; Quotas</div>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-950">
            Permanent Free quota with no cooldown; Stripe-backed paid plans
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base">
            The Free plan provides a permanent lifetime quota controlled from the backend via plan policy with <strong>no cooldown period</strong>. Paid plans fetch live prices from Stripe and renew monthly with rolling cooldown windows.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-8 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
          >
            <div>
              <strong>Stripe Pricing Error:</strong> {error}
            </div>
            <button
              type="button"
              onClick={retry}
              className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-rose-100/60 text-rose-900 font-semibold border border-rose-300 transition-colors"
            >
              Retry Fetch
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-10" role="group" aria-label="Subscription Plans">
          {tiers.map((tier) => {
            const isSelected = tier.code === selectedCode;
            const priceText = getTierPriceLabel(tier);
            const cycleText = getTierCycleLabel(tier);
            const isPaidError = tier.code !== 'INDIVIDUAL' && !loading && !prices[tier.code as PaidTierCode];

            return (
              <article
                key={tier.code}
                onClick={() => setSelectedCode(tier.code)}
                className={`p-6 rounded-2xl bg-white border flex flex-col justify-between gap-6 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-emerald-600 ring-2 ring-emerald-600/20 -translate-y-0.5 shadow-md'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-950 m-0">{tier.label}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${tier.badgeClass}`}>
                      {tier.badgeText}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className={`font-extrabold ${isPaidError ? 'text-lg text-rose-700' : 'text-3xl text-slate-950'}`}>
                      {priceText}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{cycleText}</span>
                  </div>

                  <div className={`text-xs font-semibold border rounded-lg px-2.5 py-1.5 ${tier.quotaBadgeClass}`}>
                    {tier.defaultQuota.toLocaleString()} requests {isPermanent ? 'lifetime' : '/ mo'} · {tier.cooldownLabel}
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed m-0">{tier.description}</p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCode(tier.code);
                  }}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    isSelected
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
                  }`}
                >
                  {isSelected ? `Selected: ${tier.label}` : `Select ${tier.label}`}
                </button>
              </article>
            );
          })}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold text-slate-950 m-0">Interactive Quota &amp; Cooldown Estimator</h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5 mb-0">
                    Preview usage against the selected plan or toggle a plan policy Free lifetime cap override.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Fits: {recommendedPlan}
                </span>
              </div>

              <label className="inline-flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remoteFreeOverride}
                  onChange={(e) => setRemoteFreeOverride(e.target.checked)}
                />
                <span>Simulate plan policy Free Cap = 500 lifetime requests (still permanent, no cooldown)</span>
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs sm:text-sm font-semibold">
                  <label htmlFor="quotaSlider">
                    {isPermanent ? 'Projected Lifetime Requests (No Cooldown)' : 'Projected Monthly Requests'}
                  </label>
                  <span className="font-mono text-emerald-700">
                    {projectedVolume.toLocaleString()} {isPermanent ? '/ lifetime' : '/ mo'}
                  </span>
                </div>
                <input
                  id="quotaSlider"
                  type="range"
                  min={50}
                  max={30000}
                  step={50}
                  value={projectedVolume}
                  onChange={(e) => setProjectedVolume(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full transition-all duration-200"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: delta < 0 ? '#dc2626' : pct > 85 ? '#d97706' : '#059669',
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    {isPermanent
                      ? `${pct}% of Free permanent lifetime cap (${currentTier.defaultQuota.toLocaleString()}) · no cooldown`
                      : `${pct}% of ${currentTier.code} monthly quota (${currentTier.defaultQuota.toLocaleString()}) · ${currentTier.cooldownLabel}`}
                  </span>
                  <span className={delta < 0 ? 'font-semibold text-rose-700' : 'font-medium text-slate-700'}>
                    {delta >= 0
                      ? `${delta.toLocaleString()} ${isPermanent ? 'lifetime' : 'monthly'} requests remaining`
                      : `${Math.abs(delta).toLocaleString()} over ${isPermanent ? 'permanent Free cap' : 'monthly quota'}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-slate-900 text-slate-100 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Selected Configuration
                </span>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {currentTier.code}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm text-slate-400">Stripe Plan Price</span>
                <span className="text-xl font-extrabold text-white">{summaryPriceDisplay}</span>
              </div>

              <div className="space-y-2 text-xs sm:text-sm border-t border-slate-800 pt-3">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Quota Window:</span>
                  <span className="font-semibold text-slate-100">
                    {isPermanent
                      ? `Permanent lifetime (${currentTier.defaultQuota.toLocaleString()} total)`
                      : `Monthly (${currentTier.defaultQuota.toLocaleString()} / mo)`}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Cooldown Policy:</span>
                  <span className="font-semibold text-slate-100">{currentTier.cooldownLabel}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Quota Source:</span>
                  <span className="font-semibold text-slate-100">
                    {isPermanent ? 'plan policy flag' : 'Monthly subscription'}
                  </span>
                </div>
              </div>

              <Link
                to="/signup"
                className="block w-full text-center py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition-colors no-underline"
              >
                Continue with {currentTier.label}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
