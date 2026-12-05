import { Link } from 'react-router-dom';
import { AuthSession } from '@vouchflow/core-domain';
import '../styles/authGlass.css';
import { AuthMode } from '../mvi/AuthContract';
import { AuthUseCases, useAuthStore } from '../mvi/useAuthStore';
import { AuthGlassPanel } from '../components/AuthGlassPanel';
import { LoginForm } from '../components/LoginForm';
import { SignupForm } from '../components/SignupForm';
import { ForgotPasswordForm } from '../components/ForgotPasswordForm';
import { VerifyOtpForm } from '../components/VerifyOtpForm';

export interface AuthPageProps {
  initialMode?: AuthMode;
  initialInfoMessage?: string | null;
  useCases: AuthUseCases;
  onAuthenticated?: (session: AuthSession) => void;
  onModeChange?: (mode: AuthMode) => void;
}

export function AuthPage({
  initialMode = 'login',
  initialInfoMessage = null,
  useCases,
  onAuthenticated,
  onModeChange,
}: AuthPageProps) {
  const { state, dispatch: rawDispatch } = useAuthStore(
    initialMode,
    useCases,
    onAuthenticated,
    initialInfoMessage
  );

  const dispatch = (intent: Parameters<typeof rawDispatch>[0]) => {
    rawDispatch(intent);
    if (intent.type === 'SWITCH_MODE') {
      onModeChange?.(intent.mode);
    }
  };

  return (
    <div className="vf-auth-viewport">
      <div className="vf-auth-shell">
        <AuthGlassPanel
          mode={state.mode}
          onSwitchMode={(mode) => dispatch({ type: 'SWITCH_MODE', mode })}
        />

        <div className="vf-auth-form-pane">
          {state.errorMessage ? (
            <div
              role="alert"
              style={{
                marginBottom: '16px',
                padding: '11px 14px',
                borderRadius: '14px',
                background: 'var(--vf-err-bg)',
                border: '1px solid var(--vf-err-border)',
                color: 'var(--vf-err-text)',
                fontSize: '13px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <span>{state.errorMessage}</span>
              {state.errorMessage.toLowerCase().includes('no account found') ? (
                <button
                  type="button"
                  onClick={() => {
                    const candidateEmail =
                      state.mode === 'forgot'
                        ? state.forgotEmail
                        : state.loginFields.email;
                    if (candidateEmail.trim()) {
                      dispatch({
                        type: 'UPDATE_SIGNUP_FIELD',
                        field: 'email',
                        value: candidateEmail.trim(),
                      });
                    }
                    dispatch({ type: 'SWITCH_MODE', mode: 'signup' });
                  }}
                  style={{
                    alignSelf: 'flex-start',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: '12px',
                    fontWeight: 600,
                    color: 'var(--vf-err-text)',
                    textDecoration: 'underline',
                    textUnderlineOffset: '3px',
                    cursor: 'pointer',
                  }}
                >
                  Create owner account with this email →
                </button>
              ) : null}
            </div>
          ) : null}

          {state.infoMessage ? (
            <div
              role="status"
              style={{
                marginBottom: '16px',
                padding: '11px 14px',
                borderRadius: '14px',
                background: 'var(--vf-ok-bg)',
                border: '1px solid var(--vf-ok-border)',
                color: 'var(--vf-ok-text)',
                fontSize: '13px',
              }}
            >
              {state.infoMessage}
            </div>
          ) : null}

          {state.mode === 'login' ? (
            <LoginForm
              fields={state.loginFields}
              showPassword={state.showPassword}
              isSubmitting={state.isSubmitting}
              onFieldChange={(field, value) =>
                dispatch({ type: 'UPDATE_LOGIN_FIELD', field, value })
              }
              onTogglePassword={() => dispatch({ type: 'TOGGLE_SHOW_PASSWORD' })}
              onForgotClick={() =>
                dispatch({ type: 'SWITCH_MODE', mode: 'forgot' })
              }
              onSubmit={() => dispatch({ type: 'SUBMIT_LOGIN' })}
            />
          ) : null}

          {state.mode === 'signup' ? (
            <SignupForm
              fields={state.signupFields}
              showPassword={state.showPassword}
              isSubmitting={state.isSubmitting}
              onFieldChange={(field, value) =>
                dispatch({ type: 'UPDATE_SIGNUP_FIELD', field, value })
              }
              onTogglePassword={() => dispatch({ type: 'TOGGLE_SHOW_PASSWORD' })}
              onSubmit={() => dispatch({ type: 'SUBMIT_SIGNUP' })}
            />
          ) : null}

          {state.mode === 'forgot' ? (
            <ForgotPasswordForm
              email={state.forgotEmail}
              isSubmitting={state.isSubmitting}
              onEmailChange={(email) =>
                dispatch({ type: 'UPDATE_FORGOT_EMAIL', email })
              }
              onBackToLogin={() =>
                dispatch({ type: 'SWITCH_MODE', mode: 'login' })
              }
              onSubmit={() => dispatch({ type: 'SUBMIT_FORGOT_PASSWORD' })}
            />
          ) : null}

          {state.mode === 'verify' && state.challenge ? (
            <VerifyOtpForm
              challenge={state.challenge}
              otpCode={state.otpCode}
              newPassword={state.newPassword}
              confirmPassword={state.confirmPassword}
              showPassword={state.showPassword}
              resendCooldownSec={state.resendCooldownSec}
              isSubmitting={state.isSubmitting}
              onCodeChange={(code) =>
                dispatch({ type: 'UPDATE_OTP_CODE', code })
              }
              onNewPasswordChange={(password) =>
                dispatch({ type: 'UPDATE_NEW_PASSWORD', password })
              }
              onConfirmPasswordChange={(password) =>
                dispatch({ type: 'UPDATE_CONFIRM_PASSWORD', password })
              }
              onTogglePassword={() => dispatch({ type: 'TOGGLE_SHOW_PASSWORD' })}
              onResend={() => dispatch({ type: 'SUBMIT_RESEND_OTP' })}
              onBack={() =>
                dispatch({
                  type: 'SWITCH_MODE',
                  mode:
                    state.challenge?.purpose === 'SIGNUP_VERIFY'
                      ? 'signup'
                      : state.challenge?.purpose === 'PASSWORD_RESET'
                        ? 'forgot'
                        : 'login',
                })
              }
              onSubmit={() => dispatch({ type: 'SUBMIT_VERIFY_OTP' })}
            />
          ) : null}

          <div
            style={{
              marginTop: '18px',
              paddingTop: '16px',
              borderTop: '1px solid var(--vf-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {state.mode === 'login' ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  fontSize: '13px',
                }}
              >
                <span style={{ color: 'var(--vf-text-secondary)' }}>
                  New to VouchFlow?
                </span>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SWITCH_MODE', mode: 'signup' })}
                  className="vf-btn-outline"
                >
                  Create owner account
                </button>
              </div>
            ) : null}

            {state.mode === 'signup' ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  fontSize: '13px',
                }}
              >
                <span style={{ color: 'var(--vf-text-secondary)' }}>
                  Already have an account?
                </span>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SWITCH_MODE', mode: 'login' })}
                  className="vf-btn-outline"
                >
                  Sign in
                </button>
              </div>
            ) : null}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '12px',
                color: 'var(--vf-text-muted-surface)',
              }}
            >
              <span>Public API integration?</span>
              <Link
                to="/docs"
                style={{
                  color: 'var(--vf-text)',
                  fontWeight: 500,
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                Explore /docs
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
