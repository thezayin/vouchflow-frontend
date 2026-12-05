import React from 'react';
import { ArrowRight } from 'lucide-react';
import { DefaultChannel } from '@vouchflow/core-domain';
import { PrimaryPillButton } from '@vouchflow/core-ui';
import { SignupFormFields } from '../mvi/AuthContract';
import { PasswordField } from './PasswordField';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

export interface SignupFormProps {
  fields: SignupFormFields;
  showPassword: boolean;
  isSubmitting: boolean;
  onFieldChange: (
    field: keyof SignupFormFields,
    value: string | number
  ) => void;
  onTogglePassword: () => void;
  onSubmit: () => void;
}

export function SignupForm({
  fields,
  showPassword,
  isSubmitting,
  onFieldChange,
  onTogglePassword,
  onSubmit,
}: SignupFormProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}
    >
      <div>
        <h1 style={{ margin: '0 0 4px', fontSize: '26px', fontWeight: 600 }}>
          Sign up
        </h1>
        <p
          style={{
            margin: 0,
            fontSize: '13px',
            color: 'var(--vf-text-muted-surface)',
          }}
        >
          Create your single-owner business account
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '12px',
        }}
      >
        <label className="vf-auth-label">
          <span>Your name</span>
          <input
            type="text"
            value={fields.name}
            onChange={(e) => onFieldChange('name', e.target.value)}
            placeholder="Alex Morgan"
            autoComplete="name"
            className="vf-auth-input"
          />
        </label>

        <label className="vf-auth-label">
          <span>Business name</span>
          <input
            type="text"
            value={fields.businessName}
            onChange={(e) => onFieldChange('businessName', e.target.value)}
            placeholder="Northside Dental"
            className="vf-auth-input"
          />
        </label>
      </div>

      <label className="vf-auth-label">
        <span>Email address</span>
        <input
          type="email"
          value={fields.email}
          onChange={(e) => onFieldChange('email', e.target.value)}
          placeholder="alex@northsidedental.com"
          autoComplete="email"
          className="vf-auth-input"
        />
      </label>

      <PasswordField
        label="Set password"
        value={fields.password}
        placeholder="Minimum 8 characters"
        showPassword={showPassword}
        autoComplete="new-password"
        onChange={(value) => onFieldChange('password', value)}
        onToggleVisibility={onTogglePassword}
      />

      <PasswordField
        label="Confirm password"
        value={fields.confirmPassword}
        placeholder="Re-enter your password"
        showPassword={showPassword}
        autoComplete="new-password"
        onChange={(value) => onFieldChange('confirmPassword', value)}
        onToggleVisibility={onTogglePassword}
      />

      <PasswordStrengthMeter
        password={fields.password}
        confirmPassword={fields.confirmPassword}
        showConfirmCheck={true}
      />

      <label className="vf-auth-label">
        <span>Public review destination URL</span>
        <input
          type="url"
          value={fields.reviewUrl}
          onChange={(e) => onFieldChange('reviewUrl', e.target.value)}
          placeholder="https://g.page/r/your-business/review"
          className="vf-auth-input"
        />
      </label>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 110px',
          gap: '12px',
        }}
      >
        <label className="vf-auth-label">
          <span>Default channel</span>
          <select
            value={fields.defaultChannel}
            onChange={(e) =>
              onFieldChange('defaultChannel', e.target.value as DefaultChannel)
            }
            className="vf-auth-input"
          >
            <option value="SMS">SMS</option>
            <option value="EMAIL">Email</option>
            <option value="BOTH">SMS + Email</option>
          </select>
        </label>

        <label className="vf-auth-label">
          <span>Cooldown (days)</span>
          <input
            type="number"
            min={1}
            max={365}
            value={fields.cooldownDays}
            onChange={(e) =>
              onFieldChange('cooldownDays', Number(e.target.value) || 30)
            }
            className="vf-auth-input"
          />
        </label>
      </div>

      <PrimaryPillButton
        type="submit"
        disabled={isSubmitting}
        style={{ width: '100%', height: '44px', marginTop: '4px' }}
      >
        {isSubmitting ? 'Creating account...' : 'Create account'}
        <ArrowRight size={15} />
      </PrimaryPillButton>
    </form>
  );
}
