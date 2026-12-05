import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthSession } from '@vouchflow/core-domain';

interface HeroAndSimulatorProps {
  session: AuthSession | null;
}

type DashboardTab = 'overview' | 'guardrails' | 'queue';

const monoStyle = { fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace' };

export function HeroAndSimulator({ session }: HeroAndSimulatorProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [replayedIds, setReplayedIds] = useState<string[]>([]);

  const toggleReplay = (jobId: string) => {
    setReplayedIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
  };

  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white via-slate-50/70 to-slate-50 py-14 sm:py-20">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Hero Copy (Scaled Up) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs sm:text-sm font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Multi-Tenant Review Dispatch · Cooldown &amp; Consent Guardrails</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[50px] font-extrabold tracking-tight text-slate-950 leading-[1.1] m-0">
              Turn post-visit moments into <span className="text-emerald-600">verified customer reviews</span> on autopilot.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed m-0">
              VouchFlow orchestrates SMS and email review invitations with customer cooldown windows, opt-out enforcement, dead-letter replay, and plan policy-managed Free plan limits.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to={session ? '/dashboard' : '/signup'}
                className="px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-base shadow-sm shadow-emerald-600/20 transition-all no-underline"
              >
                {session ? 'Open Dashboard' : 'Create Workspace'}
              </Link>
              <a
                href="#pipeline"
                className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-base border border-slate-300 transition-colors no-underline"
              >
                Inspect Dispatch Pipeline
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200/90">
              <div>
                <div className="text-base sm:text-lg font-bold text-slate-950">Free · No Cooldown</div>
                <div className="text-xs sm:text-sm text-slate-500 mt-1">Permanent plan policy quota</div>
              </div>
              <div>
                <div className="text-base sm:text-lg font-bold text-slate-950">SMS + Email</div>
                <div className="text-xs sm:text-sm text-slate-500 mt-1">Queue delivery &amp; retries</div>
              </div>
              <div>
                <div className="text-base sm:text-lg font-bold text-slate-950">Audit &amp; Replay</div>
                <div className="text-xs sm:text-sm text-slate-500 mt-1">Trace &amp; DLQ recovery</div>
              </div>
            </div>
          </div>

          {/* Right SaaS Dashboard Preview */}
          <div className="lg:col-span-7 w-full">
            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-lg overflow-hidden">
              {/* Top Console Bar */}
              <div className="px-5 py-3.5 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold text-xs">
                    VF
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white flex items-center gap-2">
                      <span>Northside Dental</span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Live Console
                      </span>
                    </div>
                    <div style={monoStyle} className="text-[11px] text-slate-400">
                      tenant_uk_01 · sms + email
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800" role="tablist" aria-label="Dashboard Preview Views">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'overview'}
                    onClick={() => setActiveTab('overview')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      activeTab === 'overview'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Overview
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'guardrails'}
                    onClick={() => setActiveTab('guardrails')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      activeTab === 'guardrails'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Quotas &amp; Rules
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'queue'}
                    onClick={() => setActiveTab('queue')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      activeTab === 'queue'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Queue &amp; DLQ
                  </button>
                </div>
              </div>

              {/* Dashboard Body */}
              <div className="p-5 bg-slate-50/70 space-y-4">
                {/* 4 KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/90 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Invites Sent</div>
                    <div style={monoStyle} className="text-xl font-bold text-slate-950">1,150</div>
                    <div className="text-[11px] text-emerald-700 font-medium">+18.4% cycle</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/90 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Delivery Rate</div>
                    <div style={monoStyle} className="text-xl font-bold text-slate-950">98.6%</div>
                    <div className="text-[11px] text-slate-500">SMS + Email</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/90 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Opt-Outs</div>
                    <div style={monoStyle} className="text-xl font-bold text-slate-950">24</div>
                    <div className="text-[11px] text-amber-700 font-medium">Suppressed</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/90 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">DLQ Items</div>
                    <div style={monoStyle} className="text-xl font-bold text-slate-950">
                      {replayedIds.length === 0 ? '2' : Math.max(0, 2 - replayedIds.length)}
                    </div>
                    <div className="text-[11px] text-slate-500">Replay ready</div>
                  </div>
                </div>

                {activeTab === 'overview' && (
                  <div className="p-4 rounded-xl bg-white border border-slate-200/90 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-bold text-slate-950 m-0">Recent Review Dispatches</h2>
                        <p className="text-xs text-slate-500 mt-0.5 mb-0">
                          Monthly quota: <span style={monoStyle} className="font-semibold text-slate-800">1,150 / 1,500</span>
                        </p>
                      </div>
                      <Link
                        to="/dashboard"
                        className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors no-underline shrink-0"
                      >
                        Open Workspace
                      </Link>
                    </div>

                    <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <div>
                          <div className="font-semibold text-slate-900">Samira Khan</div>
                          <div className="text-xs text-slate-500">SMS + Email · Post-visit checkup</div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          DELIVERED
                        </span>
                      </div>
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <div>
                          <div className="font-semibold text-slate-900">Tariq Mahmood</div>
                          <div className="text-xs text-slate-500">SMS · Cooldown active (9d / 30d)</div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                          COOLDOWN SKIP
                        </span>
                      </div>
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <div>
                          <div className="font-semibold text-slate-900">Hannah Patel</div>
                          <div className="text-xs text-slate-500">Email · Review link clicked</div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          REVIEWED
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'guardrails' && (
                  <div className="p-4 rounded-xl bg-white border border-slate-200/90 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-sm font-bold text-slate-950 m-0">Active Quota &amp; Cooldown Rules</h2>
                      <span style={monoStyle} className="text-xs text-emerald-700 font-semibold">
                        plan policy
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-1">
                        <div className="font-bold text-sm text-slate-950">Individual (Free) Tier</div>
                        <p className="text-slate-600 m-0 leading-relaxed">
                          Governed via plan policy as a <strong>permanent lifetime quota</strong> with <strong>no cooldown period</strong> between invites.
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                        <div className="font-bold text-sm text-slate-950">Paid Monthly Tiers</div>
                        <p className="text-slate-600 m-0 leading-relaxed">
                          Monthly billing cycle with rolling cooldown protection (e.g. 30 days) and per-channel SMS/Email opt-out enforcement.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'queue' && (
                  <div className="p-4 rounded-xl bg-white border border-slate-200/90 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-sm font-bold text-slate-950 m-0">Dead-Letter Queue Replay</h2>
                      <span style={monoStyle} className="text-xs text-slate-500">worker_pool_01</span>
                    </div>
                    <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {[
                        { id: 'job_8841', recipient: '+44 7700 900412', channel: 'SMS', reason: 'Carrier timeout (504)' },
                        { id: 'job_8849', recipient: 'ops@clinic-uk.co.uk', channel: 'EMAIL', reason: 'SMTP temporary rate limit' },
                      ].map((item) => {
                        const isRequeued = replayedIds.includes(item.id);
                        return (
                          <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                            <div>
                              <div style={monoStyle} className="font-semibold text-slate-900 text-xs">
                                {item.id} · {item.channel}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {item.recipient} — {item.reason}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleReplay(item.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0 ${
                                isRequeued
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                              }`}
                            >
                              {isRequeued ? 'Requeued ✓' : 'Replay Job'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
