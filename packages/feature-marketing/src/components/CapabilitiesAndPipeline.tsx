import { useState } from 'react';
import { CAPABILITIES, PIPELINE_STAGES, PipelineStageKey } from '../data/landingContent';

export function CapabilitiesAndPipeline() {
  const [selectedStage, setSelectedStage] = useState<PipelineStageKey>('ingest');
  const stage = PIPELINE_STAGES.find((s) => s.key === selectedStage) ?? PIPELINE_STAGES[0];

  return (
    <>
      <section id="features" className="py-16 sm:py-20 border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-2">Core Capabilities</div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-950">
              Engineered for reliable outreach and clean tenant control
            </h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              Every outbound review invite passes through policy validation, idempotent queueing, and structured delivery telemetry before hitting customer inboxes or phones.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CAPABILITIES.map((cap) => (
              <article
                key={cap.num}
                className="p-6 rounded-2xl bg-slate-50/70 border border-slate-200/90 hover:border-slate-300 transition-colors flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                    {cap.num}
                  </div>
                  <h3 className="text-lg font-bold text-slate-950">{cap.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed m-0">{cap.description}</p>
                </div>
                <div className="text-xs font-medium text-slate-500 pt-3 border-t border-slate-200/70 flex items-center justify-between">
                  <span>{cap.footerLeft}</span>
                  <span>{cap.footerRight}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="pipeline" className="py-16 sm:py-20 border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-2">Execution Pipeline</div>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-950">
                How every review request moves through VouchFlow
              </h2>
            </div>

            <div role="tablist" aria-label="Pipeline Stages" className="flex flex-wrap gap-2">
              {PIPELINE_STAGES.map((item) => {
                const active = item.key === stage.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedStage(item.key)}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {item.tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-6 p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {stage.badge}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-950 m-0">{stage.title}</h3>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed m-0">{stage.desc}</p>
                <ul className="space-y-2.5 text-sm text-slate-700 pt-1 list-none p-0 m-0">
                  {stage.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                <span className="font-mono text-xs text-slate-300">{stage.file}</span>
                <span className="text-[11px] font-medium text-emerald-400">Deterministic Policy</span>
              </div>
              <pre className="p-5 font-mono text-xs sm:text-[13px] text-slate-200 overflow-x-auto leading-relaxed flex-1 m-0">
                {stage.code}
              </pre>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
