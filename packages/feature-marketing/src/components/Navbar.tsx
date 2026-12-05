import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthSession } from '@vouchflow/core-domain';
import { NAV_LINKS } from '../data/landingContent';

interface NavbarProps {
  session: AuthSession | null;
}

export function Navbar({ session }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 h-20 flex items-center justify-between gap-6">
        <a
          href="#top"
          className="flex items-center gap-3 text-slate-900 font-bold text-lg sm:text-xl tracking-tight shrink-0 no-underline"
        >
          <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2L4 6v6c0 5.25 3.4 10.15 8 11.5 4.6-1.35 8-6.25 8-11.5V6l-8-4z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </span>
          <span>VouchFlow</span>
          <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            v2.4
          </span>
        </a>

        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7 text-[15px] font-medium text-slate-600">
          {NAV_LINKS.map((item) => (
            <a key={item.href} href={item.href} className="hover:text-slate-950 transition-colors no-underline text-inherit">
              {item.label}
            </a>
          ))}
          <Link to="/docs" className="hover:text-slate-950 transition-colors no-underline text-inherit">
            API Docs
          </Link>
        </nav>

        <div className="hidden sm:flex items-center gap-3.5 shrink-0">
          {session ? (
            <>
              {session.user.role === 'SUPER_ADMIN' && (
                <Link
                  to="/admin"
                  className="px-5 py-2.5 rounded-xl text-[15px] font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors no-underline"
                >
                  Admin
                </Link>
              )}
              <Link
                to="/dashboard"
                className="px-5 py-2.5 rounded-xl text-[15px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all no-underline"
              >
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-5 py-2.5 rounded-xl text-[15px] font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200/80 transition-colors no-underline"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="px-5 py-2.5 rounded-xl text-[15px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 transition-all no-underline"
              >
                Start Free
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="mobileNavDrawer"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </div>

      {mobileOpen && (
        <div id="mobileNavDrawer" className="md:hidden border-t border-slate-200 bg-white px-5 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-[15px] font-medium text-slate-700">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-1.5 px-2 rounded-lg hover:bg-slate-50 no-underline text-inherit"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/docs"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 px-2 rounded-lg hover:bg-slate-50 no-underline text-inherit"
            >
              API Docs
            </Link>
          </div>
          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3">
            {session ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="py-3 px-4 rounded-xl bg-emerald-600 text-white text-[15px] font-semibold text-center no-underline"
                >
                  Dashboard
                </Link>
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="py-3 px-4 rounded-xl border border-slate-300 text-[15px] font-semibold text-slate-800 text-center no-underline"
                >
                  Admin
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="py-3 px-4 rounded-xl border border-slate-300 text-[15px] font-semibold text-slate-800 text-center no-underline"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="py-3 px-4 rounded-xl bg-emerald-600 text-white text-[15px] font-semibold text-center no-underline"
                >
                  Start Free
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
