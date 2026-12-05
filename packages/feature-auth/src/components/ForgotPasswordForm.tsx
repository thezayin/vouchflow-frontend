import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PrimaryPillButton } from '@vouchflow/core-ui';

export interface ForgotPasswordFormProps {
  email: string;
  isSubmitting: boolean;
  onEmailChange: (email: string) => void;
  onBackToLogin: () => void;
  onSubmit: () => void;
}

export function ForgotPasswordForm({
  email,
  isSubmitting,
  onEmailChange,
  onBackToLogin,
  onSubmit,
}: ForgotPasswordFormProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
    >
      <div>
        <h1 style={{ margin: '0 0 4px', fontSize: '26px', fontWeight: 600 }}>
          Reset password
        </h1>
        <p
          style={{
            margin: 0,
            fontSize: '13px',
            color: 'var(--vf-text-muted-surface)',
          }}
        >
          We will send recovery instructions to your owner email
        </p>
      </div>

      <label className="vf-auth-label">
        <span>Email address</span>
        <input
          type="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="owner@business.com"
          autoComplete="email"
          className="vf-auth-input"
        />
      </label>

      <PrimaryPillButton
        type="submit"
        disabled={isSubmitting}
        style={{ width: '100%', height: '44px', marginTop: '4px' }}
      >
        {isSubmitting ? 'Sending link...' : 'Send reset link'}
        <ArrowRight size={15} />
      </PrimaryPillButton>

      <button
        type="button"
        onClick={onBackToLogin}
        style={{
          background: 'none',
          border: 'none',
          padding: '4px 0',
          fontSize: '13px',
          fontWeight: 500,
          color: 'var(--vf-text-secondary)',
          cursor: 'pointer',
        }}
      >
        ← Return to sign in
      </button>
    </form>
  );
}
