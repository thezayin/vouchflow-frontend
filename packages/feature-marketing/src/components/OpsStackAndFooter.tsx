import { Link } from 'react-router-dom';
import { AuthSession } from '@vouchflow/core-domain';

interface OpsStackAndFooterProps {
  session: AuthSession | null;
}

export function OpsStackAndFooter({ session }: OpsStackAndFooterProps) {
  const year = new Date().getFullYear();

  return (
    <>
      <section id="ops-stack" className="py-16 sm:py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-2">
              Operations &amp; Telemetry
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-950 m-0">
              Built for deep visibility across logs, auth, queues, and data
            </h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              Keep core audit records and operational controls in your admin console while pairing external analytics, error tracking, and uptime monitors cleanly.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-slate-300 transition-colors space-y-2">
              <div className="text-xs font-bold text-emerald-700">LOGS &amp; DEAD LETTERS</div>
              <h3 className="text-base font-bold text-slate-950 m-0">Error &amp; Replay Streams</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed m-0">
                Trace failed dispatches, inspect error payloads, and replay dead-letter jobs individually or in bulk.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-slate-300 transition-colors space-y-2">
              <div className="text-xs font-bold text-emerald-700">AUTH &amp; SECURITY</div>
              <h3 className="text-base font-bold text-slate-950 m-0">Sign-In &amp; Access Controls</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed m-0">
                Review authentication audit trails, revoke sessions, and manage tenant or user suspension states.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-slate-300 transition-colors space-y-2">
              <div className="text-xs font-bold text-emerald-700">DATA &amp; EXPORTS</div>
              <h3 className="text-base font-bold text-slate-950 m-0">Records &amp; Compliance</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed m-0">
                Inspect customers, opt-outs, and subscriptions, and export CSV reports or full tenant archives.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-slate-300 transition-colors space-y-2">
              <div className="text-xs font-bold text-emerald-700">EXTERNAL TELEMETRY</div>
              <h3 className="text-base font-bold text-slate-950 m-0">Analytics &amp; Crash Tools</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed m-0">
                Pair product analytics, crash reporting, and uptime checks with strict PII scrubbing.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-10 pb-12 border-b border-slate-800">
            <div className="lg:col-span-2 space-y-4">
              <a href="#top" className="inline-flex items-center gap-2.5 text-white font-bold text-lg no-underline">
                <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 2L4 6v6c0 5.25 3.4 10.15 8 11.5 4.6-1.35 8-6.25 8-11.5V6l-8-4z" />
                    <path d="M9 12l2 2 4-4" />
                  </svg>
                </span>
                <span>VouchFlow</span>
              </a>
              <p className="text-sm text-slate-400 max-w-sm leading-relaxed m-0">
                Automated customer review invitations across SMS and email with cooldown guardrails, consent controls, and full operational visibility.
              </p>

              <div className="flex items-center gap-3 pt-1">
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="VouchFlow on GitHub"
                  className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/60 text-slate-300 hover:text-white flex items-center justify-center transition-colors no-underline"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                  </svg>
                </a>
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="VouchFlow on X"
                  className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/60 text-slate-300 hover:text-white flex items-center justify-center transition-colors no-underline"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a
                  href="mailto:hello@vouchflow.app"
                  aria-label="Email VouchFlow"
                  className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/60 text-slate-300 hover:text-white flex items-center justify-center transition-colors no-underline"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z" />
                  </svg>
                </a>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white m-0">Product</h4>
              <ul className="space-y-2 text-sm text-slate-400 list-none p-0 m-0">
                <li><a href="#features" className="hover:text-white transition-colors no-underline text-inherit">Capabilities</a></li>
                <li><a href="#pipeline" className="hover:text-white transition-colors no-underline text-inherit">Dispatch Pipeline</a></li>
                <li><a href="#channels" className="hover:text-white transition-colors no-underline text-inherit">SMS &amp; Email Channels</a></li>
                <li><a href="#pricing" className="hover:text-white transition-colors no-underline text-inherit">Plans &amp; Quotas</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white m-0">Workspace</h4>
              <ul className="space-y-2 text-sm text-slate-400 list-none p-0 m-0">
                <li><Link to="/docs" className="hover:text-white transition-colors no-underline text-inherit">API Docs</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors no-underline text-inherit">Sign In</Link></li>
                <li><Link to="/signup" className="hover:text-white transition-colors no-underline text-inherit">Create Account</Link></li>
                {session && (
                  <li><Link to="/dashboard" className="hover:text-white transition-colors no-underline text-inherit">Dashboard</Link></li>
                )}
                {session?.user.role === 'SUPER_ADMIN' && (
                  <li><Link to="/admin" className="hover:text-white transition-colors no-underline text-inherit">Admin Console</Link></li>
                )}
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white m-0">Compliance</h4>
              <ul className="space-y-2 text-sm text-slate-400 list-none p-0 m-0">
                <li><a href="#channels" className="hover:text-white transition-colors no-underline text-inherit">Opt-Out &amp; Consent</a></li>
                <li><a href="#ops-stack" className="hover:text-white transition-colors no-underline text-inherit">Audit &amp; Data Exports</a></li>
                <li><a href="#pricing" className="hover:text-white transition-colors no-underline text-inherit">Quota &amp; Cooldown Rules</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white m-0">Contact &amp; Company</h4>
              <ul className="space-y-2 text-sm text-slate-400 list-none p-0 m-0">
                <li>
                  <a href="mailto:hello@vouchflow.app" className="hover:text-white transition-colors no-underline text-inherit">
                    hello@vouchflow.app
                  </a>
                </li>
                <li>
                  <a href="mailto:support@vouchflow.app" className="hover:text-white transition-colors no-underline text-inherit">
                    support@vouchflow.app
                  </a>
                </li>
                <li className="text-xs text-slate-500 pt-1">VouchFlow Platform · London, United Kingdom</li>
                <li className="text-xs text-slate-500">Multi-Tenant SaaS &amp; Messaging Ops</li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <span>© {year} VouchFlow. All rights reserved.</span>
            <span>Free tier governed via backend plan policy (permanent lifetime quota · no cooldown).</span>
          </div>
        </div>
      </footer>
    </>
  );
}
