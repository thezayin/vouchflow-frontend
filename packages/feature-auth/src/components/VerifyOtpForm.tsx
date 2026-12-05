import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  evaluatePasswordStrength,
  VerificationChallenge,
} from '@vouchflow/core-domain';
import { PrimaryPillButton } from '@vouchflow/core-ui';
import { PasswordField } from './PasswordField';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

export interface VerifyOtpFormProps {
  challenge: VerificationChallenge;
  otpCode: string;
  newPassword: string;
  confirmPassword: string;
  showPassword: boolean;
  resendCooldownSec: number;
  isSubmitting: boolean;
  onCodeChange: (code: string) => void;
  onNewPasswordChange: (password: string) => void;
  onConfirmPasswordChange: (password: string) => void;
  onTogglePassword: () => void;
  onResend: () => void;
  onBack: () => void;
  onSubmit: () => void;
}

const OTP_LENGTH = 6;

export function VerifyOtpForm({
  challenge,
  otpCode,
  newPassword,
  confirmPassword,
  showPassword,
  resendCooldownSec,
  isSubmitting,
  onCodeChange,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onTogglePassword,
  onResend,
  onBack,
  onSubmit,
}: VerifyOtpFormProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const lastAutoSubmittedCodeRef = useRef<string | null>(null);

  const isPasswordReset = challenge.purpose === 'PASSWORD_RESET';
  const passwordReport = evaluatePasswordStrength(newPassword);
  const canSubmitReset =
    otpCode.length === OTP_LENGTH &&
    passwordReport.isValid &&
    newPassword === confirmPassword;

  const digits = Array.from({ length: OTP_LENGTH }, (_, idx) => otpCode[idx] ?? '');

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, [challenge.email, challenge.purpose]);

  useEffect(() => {
    if (otpCode.length < OTP_LENGTH) {
      lastAutoSubmittedCodeRef.current = null;
      return;
    }

    if (isSubmitting || lastAutoSubmittedCodeRef.current === otpCode) {
      return;
    }

    if (!isPasswordReset) {
      lastAutoSubmittedCodeRef.current = otpCode;
      onSubmit();
    } else if (canSubmitReset) {
      lastAutoSubmittedCodeRef.current = otpCode;
      onSubmit();
    }
  }, [canSubmitReset, isPasswordReset, isSubmitting, onSubmit, otpCode]);

  const title =
    challenge.purpose === 'SIGNUP_VERIFY'
      ? 'Verify your email'
      : challenge.purpose === 'LOGIN_VERIFY'
        ? 'Confirm sign-in'
        : 'Set new password';

  const setDigitAt = (index: number, rawDigit: string) => {
    const cleanDigit = rawDigit.replace(/\D/g, '').slice(-1);
    const nextDigits = [...digits];
    nextDigits[index] = cleanDigit;
    const nextCode = nextDigits.join('');
    onCodeChange(nextCode);

    if (cleanDigit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[index]) {
        const nextDigits = [...digits];
        nextDigits[index] = '';
        onCodeChange(nextDigits.join(''));
      } else if (index > 0) {
        const nextDigits = [...digits];
        nextDigits[index - 1] = '';
        onCodeChange(nextDigits.join(''));
        inputRefs.current[index - 1]?.focus();
      }
      return;
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
      return;
    }

    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (
    index: number,
    e: React.ClipboardEvent<HTMLInputElement>
  ) => {
    e.preventDefault();
    const pastedDigits = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, OTP_LENGTH);

    if (!pastedDigits) return;

    const nextDigits = [...digits];
    for (let offset = 0; offset < pastedDigits.length; offset += 1) {
      const targetIdx = index + offset;
      if (targetIdx >= OTP_LENGTH) break;
      nextDigits[targetIdx] = pastedDigits[offset];
    }

    const nextCode = nextDigits.join('');
    onCodeChange(nextCode);

    const nextFocusIdx = Math.min(
      index + pastedDigits.length,
      OTP_LENGTH - 1
    );
    inputRefs.current[nextFocusIdx]?.focus();
  };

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
          {title}
        </h1>
        <p
          style={{
            margin: 0,
            fontSize: '13px',
            color: 'var(--vf-text-muted-surface)',
          }}
        >
          Code sent to <strong>{challenge.email}</strong>
        </p>
      </div>

      <div className="vf-auth-label">
        <span>6-digit verification code</span>
        <div
          role="group"
          aria-label="6-digit verification code"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
            gap: '8px',
            marginTop: '6px',
          }}
        >
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
              maxLength={1}
              value={digit}
              disabled={isSubmitting}
              onChange={(e) => setDigitAt(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={(e) => handlePaste(index, e)}
              onFocus={(e) => e.currentTarget.select()}
              className="vf-auth-input"
              style={{
                width: '100%',
                height: '50px',
                padding: 0,
                fontSize: '20px',
                fontWeight: 600,
                textAlign: 'center',
              }}
            />
          ))}
        </div>
      </div>

      {isPasswordReset ? (
        <>
          <PasswordField
            label="New password"
            value={newPassword}
            placeholder="8+ chars, uppercase, number & symbol"
            showPassword={showPassword}
            autoComplete="new-password"
            onChange={onNewPasswordChange}
            onToggleVisibility={onTogglePassword}
          />

          <PasswordField
            label="Confirm password"
            value={confirmPassword}
            placeholder="Re-enter your new password"
            showPassword={showPassword}
            autoComplete="new-password"
            onChange={onConfirmPasswordChange}
            onToggleVisibility={onTogglePassword}
          />

          <PasswordStrengthMeter
            password={newPassword}
            confirmPassword={confirmPassword}
            showConfirmCheck={true}
          />
        </>
      ) : null}

      <PrimaryPillButton
        type="submit"
        disabled={
          isSubmitting ||
          (isPasswordReset ? !canSubmitReset : otpCode.length !== OTP_LENGTH)
        }
        style={{ width: '100%', height: '44px', marginTop: '4px' }}
      >
        {isSubmitting
          ? 'Verifying...'
          : isPasswordReset
            ? 'Reset password & sign in'
            : 'Verify & continue'}
        <ArrowRight size={15} />
      </PrimaryPillButton>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          fontSize: '12px',
        }}
      >
        <button
          type="button"
          onClick={onResend}
          disabled={isSubmitting || resendCooldownSec > 0}
          className="vf-btn-outline"
          style={{ padding: '6px 14px', fontSize: '12px' }}
        >
          {resendCooldownSec > 0
            ? `Resend code in ${resendCooldownSec}s`
            : 'Resend code'}
        </button>

        <button
          type="button"
          onClick={onBack}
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
          Change email
        </button>
      </div>
    </form>
  );
}
