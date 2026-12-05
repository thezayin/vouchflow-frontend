import { Check, Circle } from 'lucide-react';
import { evaluatePasswordStrength } from '@vouchflow/core-domain';

export interface PasswordStrengthMeterProps {
  password: string;
  confirmPassword?: string;
  showConfirmCheck?: boolean;
}

export function PasswordStrengthMeter({
  password,
  confirmPassword = '',
  showConfirmCheck = false,
}: PasswordStrengthMeterProps) {
  const hasPasswordInput = password.length > 0;
  const hasConfirmInput = showConfirmCheck && confirmPassword.length > 0;

  if (!hasPasswordInput && !hasConfirmInput) {
    return null;
  }

  const report = evaluatePasswordStrength(password);
  const passwordsMatch =
    hasPasswordInput && hasConfirmInput && password === confirmPassword;

  const strengthLabel =
    report.metCount === 1
      ? 'Weak (25%)'
      : report.metCount === 2
        ? 'Fair (50%)'
        : report.metCount === 3
          ? 'Almost ready (75%)'
          : 'Strong (100%)';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      {hasPasswordInput ? (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '14px',
            background: 'var(--vf-surface-subtle, #F8FAFC)',
            border: '1px solid var(--vf-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '12px',
            }}
          >
            <span style={{ fontWeight: 500, color: 'var(--vf-text-secondary)' }}>
              Password requirements ({report.metCount}/{report.totalRules})
            </span>
            <span
              style={{
                fontWeight: 600,
                color: report.isValid
                  ? 'var(--vf-ok-text, #15803D)'
                  : 'var(--vf-text-muted-surface)',
              }}
            >
              {strengthLabel}
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={report.totalRules}
            aria-valuenow={report.metCount}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '6px',
            }}
          >
            {report.rules.map((rule, idx) => {
              const active = idx < report.metCount;
              const barColor = !active
                ? 'var(--vf-border, #E2E8F0)'
                : report.metCount === 4
                  ? '#16A34A'
                  : report.metCount >= 2
                    ? '#D97706'
                    : '#DC2626';

              return (
                <div
                  key={rule.id}
                  style={{
                    height: '6px',
                    borderRadius: '9999px',
                    background: barColor,
                    transition: 'background-color 180ms ease',
                  }}
                />
              );
            })}
          </div>

          <ul
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'grid',
              gridTemplateColumns: '1fr',
              gap: '6px',
            }}
          >
            {report.rules.map((rule) => (
              <li
                key={rule.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12px',
                  color: rule.met
                    ? 'var(--vf-ok-text, #15803D)'
                    : 'var(--vf-text-muted-surface)',
                  fontWeight: rule.met ? 500 : 400,
                }}
              >
                {rule.met ? (
                  <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <Circle size={13} strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {hasConfirmInput ? (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            fontWeight: 600,
            color: passwordsMatch
              ? 'var(--vf-ok-text, #15803D)'
              : 'var(--vf-err-text, #B91C1C)',
            paddingLeft: '4px',
          }}
        >
          {passwordsMatch ? (
            <>
              <Check size={14} strokeWidth={2.5} aria-hidden="true" />
              <span>Matched</span>
            </>
          ) : (
            <span>Passwords do not match</span>
          )}
        </div>
      ) : null}
    </div>
  );
}
