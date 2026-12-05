import React from 'react';

export type BadgeTone = 'ok' | 'warn' | 'err' | 'neutral';

export interface StatusBadgeProps {
  tone: BadgeTone;
  children: React.ReactNode;
}

const TONE_STYLES: Record<BadgeTone, React.CSSProperties> = {
  ok: {
    color: 'var(--vf-ok-text)',
    backgroundColor: 'var(--vf-ok-bg)',
    borderColor: 'var(--vf-ok-border)',
  },
  warn: {
    color: 'var(--vf-warn-text)',
    backgroundColor: 'var(--vf-warn-bg)',
    borderColor: 'var(--vf-warn-border)',
  },
  err: {
    color: 'var(--vf-err-text)',
    backgroundColor: 'var(--vf-err-bg)',
    borderColor: 'var(--vf-err-border)',
  },
  neutral: {
    color: 'var(--vf-text-secondary)',
    backgroundColor: 'var(--vf-surface-subtle)',
    borderColor: 'var(--vf-border-strong)',
  },
};

export function StatusBadge({ tone, children }: StatusBadgeProps) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 9px',
        borderRadius: 'var(--vf-r-badge)',
        fontSize: '11px',
        fontWeight: 600,
        border: '1px solid transparent',
        whiteSpace: 'nowrap',
        ...TONE_STYLES[tone],
      }}
    >
      {children}
    </span>
  );
}
