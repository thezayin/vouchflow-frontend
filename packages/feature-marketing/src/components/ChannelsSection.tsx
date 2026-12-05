export function ChannelsSection() {
  return (
    <section id="channels" className="py-16 sm:py-20 border-b border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-2">Delivery Channels</div>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-950">
            Reach customers via SMS, Email, or both in a single request
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base">
            Configure a default channel per business or override per dispatch while respecting customer-level opt-outs and template placeholders.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-950 m-0">SMS Invitations</h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200/80 text-slate-700">
                E.164
              </span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed m-0">
              Short, high-readability review links delivered with optional scheduled delay windows and automatic SMS opt-out suppression.
            </p>
            <ul className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-200 list-none p-0 m-0">
              <li>• Optional delay in minutes before send</li>
              <li>• Independent <code className="font-mono">smsOptedOut</code> check</li>
              <li>• Retries &amp; dead-letter inspection</li>
            </ul>
          </div>

          <div className="p-6 rounded-2xl border border-emerald-200 bg-emerald-50/30 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-950 m-0">Email Invitations &amp; OTP</h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                Branded
              </span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed m-0">
              Clean transactional HTML and plain-text messages for review requests as well as 6-digit verification codes for signup, login, and password reset.
            </p>
            <ul className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-emerald-200/70 list-none p-0 m-0">
              <li>• Template <code className="font-mono">{'{{link}}'}</code> placeholder validation</li>
              <li>• Sandbox template preview before live send</li>
              <li>• Independent <code className="font-mono">emailOptedOut</code> check</li>
            </ul>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-950 m-0">Dual-Channel (BOTH)</h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                Combined
              </span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed m-0">
              Dispatch across SMS and email together when both contact methods are present, evaluating consent per channel independently.
            </p>
            <ul className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-200 list-none p-0 m-0">
              <li>• Partial opt-out still allows eligible channel</li>
              <li>• Funnel &amp; per-channel delivery metrics</li>
              <li>• CSV export for full request history</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
