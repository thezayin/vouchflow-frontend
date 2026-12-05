import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthMode } from '../mvi/AuthContract';

export interface AuthGlassPanelProps {
  mode: AuthMode;
  onSwitchMode: (mode: AuthMode) => void;
}

const MODE_COPY: Record<
  AuthMode,
  {
    eyebrow: string;
    headline: string;
    subtitle: string;
    metricLabel: string;
    metricValue: string;
    footerPrompt: string;
    footerAction: string;
    targetMode: AuthMode;
  }
> = {
  login: {
    eyebrow: 'Welcome back',
    headline: 'Automated reviews, calm and on schedule.',
    subtitle:
      'Monitor SMS and email delivery, enforce customer cooldowns, and track conversion from one workspace.',
    metricLabel: 'ACTIVE PROTECTION',
    metricValue: 'Email 2FA + cooldown suppression active',
    footerPrompt: 'Don’t have a business workspace yet?',
    footerAction: 'Create owner account',
    targetMode: 'signup',
  },
  signup: {
    eyebrow: 'Owner onboarding',
    headline: 'Launch your review engine in two minutes.',
    subtitle:
      'Set up your single-owner business workspace, API keys, and POS webhook secret immediately.',
    metricLabel: 'INCLUDED ON START',
    metricValue: 'REST API + Webhook dispatch ready',
    footerPrompt: 'Already registered with VouchFlow?',
    footerAction: 'Sign in to console',
    targetMode: 'login',
  },
  forgot: {
    eyebrow: 'Account recovery',
    headline: 'Regain access to your owner console.',
    subtitle:
      'Enter the email linked to your VouchFlow business owner profile to receive a 6-digit recovery code.',
    metricLabel: 'SECURITY',
    metricValue: '10-minute single-use verification code',
    footerPrompt: 'Remembered your password?',
    footerAction: 'Back to sign in',
    targetMode: 'login',
  },
  verify: {
    eyebrow: 'Email verification',
    headline: 'Check your inbox for your 6-digit code.',
    subtitle:
      'We sent a one-time verification code to confirm your identity before unlocking your owner workspace.',
    metricLabel: 'EXPIRES IN 10 MINUTES',
    metricValue: 'SHA-256 protected one-time code',
    footerPrompt: 'Entered the wrong email address?',
    footerAction: 'Back to sign in',
    targetMode: 'login',
  },
};

export function AuthGlassPanel({ mode, onSwitchMode }: AuthGlassPanelProps) {
  const content = MODE_COPY[mode];

  return (
    <div className="vf-glass-stage">
      <div className="vf-glass-orb-emerald" aria-hidden="true" />
      <div className="vf-glass-orb-slate" aria-hidden="true" />
      <div className="vf-glass-ring" aria-hidden="true" />

      <div className="vf-glass-card">
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '28px',
            }}
          >
            <span className="vf-glass-badge">
              <span
                aria-hidden="true"
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '9999px',
                  background: 'var(--vf-green)',
                }}
              />
              VOUCHFLOW
            </span>

            <Link to="/docs" className="vf-glass-docs-link">
              API Docs →
            </Link>
          </div>

          <div
            style={{
              fontSize: '13px',
              fontWeight: 500,
              color: 'rgba(255, 255, 255, 0.78)',
              marginBottom: '6px',
            }}
          >
            {content.eyebrow}
          </div>

          <h2
            style={{
              margin: '0 0 12px',
              fontSize: '25px',
              lineHeight: 1.24,
              fontWeight: 600,
              letterSpacing: '-0.01em',
              color: '#FFFFFF',
            }}
          >
            {content.headline}
          </h2>

          <p
            style={{
              margin: '0 0 22px',
              fontSize: '13px',
              lineHeight: 1.55,
              color: 'rgba(255, 255, 255, 0.76)',
            }}
          >
            {content.subtitle}
          </p>

          <div className="vf-glass-metric-box">
            <span
              style={{
                fontSize: '10px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                color: 'rgba(255, 255, 255, 0.65)',
              }}
            >
              {content.metricLabel}
            </span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                fontWeight: 500,
                color: '#FFFFFF',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '9999px',
                  background: 'var(--vf-green)',
                  flexShrink: 0,
                }}
              />
              {content.metricValue}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            alignItems: 'flex-start',
          }}
        >
          <span
            style={{
              fontSize: '12px',
              color: 'rgba(255, 255, 255, 0.75)',
            }}
          >
            {content.footerPrompt}
          </span>
          <button
            type="button"
            onClick={() => onSwitchMode(content.targetMode)}
            className="vf-glass-pill-btn"
          >
            {content.footerAction}
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
