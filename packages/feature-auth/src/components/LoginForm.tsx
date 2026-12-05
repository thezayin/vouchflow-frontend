import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PrimaryPillButton } from '@vouchflow/core-ui';
import { LoginFormFields } from '../mvi/AuthContract';
import { PasswordField } from './PasswordField';

export interface LoginFormProps {
  fields: LoginFormFields;
  showPassword: boolean;
  isSubmitting: boolean;
  onFieldChange: (field: keyof LoginFormFields, value: string) => void;
  onTogglePassword: () => void;
  onForgotClick: () => void;
  onSubmit: () => void;
}

export function LoginForm({
  fields,
  showPassword,
  isSubmitting,
  onFieldChange,
  onTogglePassword,
  onForgotClick,
  onSubmit,
}: LoginFormProps) {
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
          Sign in
        </h1>
        <p
          style={{
            margin: 0,
            fontSize: '13px',
            color: 'var(--vf-text-muted-surface)',
          }}
        >
          Access your VouchFlow owner console
        </p>
      </div>

      <label className="vf-auth-label">
        <span>Email address</span>
        <input
          type="email"
          value={fields.email}
          onChange={(e) => onFieldChange('email', e.target.value)}
          placeholder="owner@business.com"
          autoComplete="email"
          className="vf-auth-input"
        />
      </label>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <PasswordField
          label="Password"
          value={fields.password}
          showPassword={showPassword}
          autoComplete="current-password"
          onChange={(value) => onFieldChange('password', value)}
          onToggleVisibility={onTogglePassword}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onForgotClick}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              fontSize: '12px',
              fontWeight: 500,
              color: 'var(--vf-text-secondary)',
              cursor: 'pointer',
              textDecoration: 'underline',
              textUnderlineOffset: '3px',
            }}
          >
            Forgot password?
          </button>
        </div>
      </div>

      <PrimaryPillButton
        type="submit"
        disabled={isSubmitting}
        style={{ width: '100%', height: '44px', marginTop: '4px' }}
      >
        {isSubmitting ? 'Signing in...' : 'Sign in'}
        <ArrowRight size={15} />
      </PrimaryPillButton>
    </form>
  );
}
