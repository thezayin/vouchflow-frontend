import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sliders, Terminal } from 'lucide-react';
import { AuthSession } from '@vouchflow/core-domain';

interface HeroSectionProps {
  session: AuthSession | null;
}

export function HeroSection({ session }: HeroSectionProps) {
  return (
    <section
      style={{
        maxWidth: '1160px',
        margin: '0 auto',
        padding: '44px 20px 24px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '20px',
        alignItems: 'stretch',
      }}
    >
      <div
        style={{
          backgroundColor: 'var(--vf-surface)',
          border: '1px solid var(--vf-border)',
          borderRadius: 'var(--vf-r-card)',
          padding: '32px',
          boxShadow: 'var(--vf-shadow-card)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <span
            style={{
              alignSelf: 'flex-start',
              padding: '4px 10px',
              borderRadius: 'var(--vf-r-pill)',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: 'var(--vf-ok-bg)',
              color: 'var(--vf-ok-text)',
              border: '1px solid var(--vf-ok-border)',
            }}
          >
            Review Dispatch, Quota & Ops Platform
          </span>

          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(28px, 4vw, 42px)',
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              color: 'var(--vf-text)',
            }}
          >
            Send review requests cleanly with strict quota and cooldown rules.
          </h1>

          <p
            style={{
              margin: 0,
              fontSize: '15px',
              lineHeight: 1.55,
              color: 'var(--vf-text-secondary)',
            }}
          >
            Automate post-service review dispatches across email and SMS while keeping
            customer cooldowns, opt-outs, webhook retries, and operator controls predictable.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <Link to={session ? '/dashboard' : '/signup'} className="vf-btn-primary">
            <span>{session ? 'Go to Dashboard' : 'Start Free Account'}</span>
            <ArrowRight size={15} />
          </Link>
          <Link to="/docs" className="vf-btn-outline">
            <Terminal size={15} />
            <span>Explore API Docs</span>
          </Link>
        </div>
      </div>

      <div
        style={{
          backgroundColor: 'var(--vf-surface)',
          border: '1px solid var(--vf-border)',
          borderRadius: 'var(--vf-r-card)',
          padding: '28px',
          boxShadow: 'var(--vf-shadow-card)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
          <Sliders size={17} />
          <span>Quota & Cooldown Guarantee</span>
        </div>

        <div
          style={{
            padding: '14px 16px',
            borderRadius: '16px',
            backgroundColor: 'var(--vf-surface-subtle)',
            border: '1px solid var(--vf-border)',
          }}
        >
          <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '4px' }}>
            Free Tier: Permanent Lifetime Quota, No Cooldown
          </div>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--vf-text-secondary)' }}>
            Controlled via backend/plan policyuration as a permanent lifetime cap with
            zero cooldown delay—never reset on a monthly timer.
          </p>
        </div>

        <div
          style={{
            padding: '14px 16px',
            borderRadius: '16px',
            backgroundColor: 'var(--vf-surface-subtle)',
            border: '1px solid var(--vf-border)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 600,
              fontSize: '14px',
              marginBottom: '4px',
            }}
          >
            <ShieldCheck size={16} />
            <span>Paid Tiers: Rolling Monthly Quota & Cooldown</span>
          </div>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--vf-text-secondary)' }}>
            Paid plans enforce per-recipient cooldown windows so repeat customers are not
            spammed between visits.
          </p>
        </div>
      </div>
    </section>
  );
}
