import { useCallback, useEffect, useState } from 'react';
import {
  AuthSession,
  LoginUseCase,
  RequestPasswordResetUseCase,
  ResendOtpUseCase,
  ResetPasswordUseCase,
  SignupUseCase,
  VerifyOtpUseCase,
} from '@vouchflow/core-domain';
import { AuthIntent, AuthMode, AuthState } from './AuthContract';

export interface AuthUseCases {
  readonly loginUseCase: LoginUseCase;
  readonly signupUseCase: SignupUseCase;
  readonly verifyOtpUseCase: VerifyOtpUseCase;
  readonly resendOtpUseCase: ResendOtpUseCase;
  readonly requestPasswordResetUseCase: RequestPasswordResetUseCase;
  readonly resetPasswordUseCase: ResetPasswordUseCase;
}

export function useAuthStore(
  initialMode: AuthMode,
  useCases: AuthUseCases,
  onAuthenticated?: (session: AuthSession) => void,
  initialInfoMessage?: string | null
): {
  state: AuthState;
  dispatch: (intent: AuthIntent) => void;
} {
  const [state, setState] = useState<AuthState>(() => ({
    mode: initialMode,
    showPassword: false,
    loginFields: { email: '', password: '' },
    signupFields: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      businessName: '',
      reviewUrl: '',
      defaultChannel: 'SMS',
      cooldownDays: 30,
    },
    forgotEmail: '',
    challenge: null,
    otpCode: '',
    newPassword: '',
    confirmPassword: '',
    resendCooldownSec: 0,
    isSubmitting: false,
    errorMessage: null,
    infoMessage: initialInfoMessage ?? null,
    session: null,
  }));

  useEffect(() => {
    if (state.resendCooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setState((prev) => ({
        ...prev,
        resendCooldownSec: Math.max(0, prev.resendCooldownSec - 1),
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [state.resendCooldownSec]);

  useEffect(() => {
    setState((prev) =>
      prev.mode === 'verify' || prev.mode === initialMode
        ? prev
        : { ...prev, mode: initialMode, errorMessage: null, infoMessage: null }
    );
  }, [initialMode]);

  useEffect(() => {
    if (initialInfoMessage) {
      setState((prev) => ({
        ...prev,
        infoMessage: initialInfoMessage,
      }));
    }
  }, [initialInfoMessage]);

  const dispatch = useCallback(
    (intent: AuthIntent) => {
      if (intent.type === 'SUBMIT_LOGIN') {
        setState((prev) => ({
          ...prev,
          isSubmitting: true,
          errorMessage: null,
          infoMessage: null,
        }));

        useCases.loginUseCase
          .execute({
            ...state.loginFields,
          })
          .then((challenge) => {
            setState((prev) => ({
              ...prev,
              isSubmitting: false,
              mode: 'verify',
              challenge,
              otpCode: '',
              resendCooldownSec: 60,
              infoMessage: challenge.message,
            }));
          })
          .catch((err: unknown) => {
            setState((prev) => ({
              ...prev,
              isSubmitting: false,
              errorMessage:
                err instanceof Error ? err.message : 'Sign in failed.',
            }));
          });
        return;
      }

      if (intent.type === 'SUBMIT_SIGNUP') {
        setState((prev) => ({
          ...prev,
          isSubmitting: true,
          errorMessage: null,
          infoMessage: null,
        }));

        useCases.signupUseCase
          .execute({
            ...state.signupFields,
          })
          .then((challenge) => {
            setState((prev) => ({
              ...prev,
              isSubmitting: false,
              mode: 'verify',
              challenge,
              otpCode: '',
              resendCooldownSec: 60,
              infoMessage: challenge.message,
            }));
          })
          .catch((err: unknown) => {
            setState((prev) => ({
              ...prev,
              isSubmitting: false,
              errorMessage:
                err instanceof Error ? err.message : 'Account creation failed.',
            }));
          });
        return;
      }

      if (intent.type === 'SUBMIT_FORGOT_PASSWORD') {
        setState((prev) => ({
          ...prev,
          isSubmitting: true,
          errorMessage: null,
          infoMessage: null,
        }));

        useCases.requestPasswordResetUseCase
          .execute(state.forgotEmail)
          .then((challenge) => {
            setState((prev) => ({
              ...prev,
              isSubmitting: false,
              mode: 'verify',
              challenge,
              otpCode: '',
              newPassword: '',
              confirmPassword: '',
              resendCooldownSec: 60,
              infoMessage: challenge.message,
            }));
          })
          .catch((err: unknown) => {
            setState((prev) => ({
              ...prev,
              isSubmitting: false,
              errorMessage:
                err instanceof Error ? err.message : 'Password reset failed.',
            }));
          });
        return;
      }

      if (intent.type === 'SUBMIT_VERIFY_OTP') {
        const challenge = state.challenge;
        if (!challenge) return;

        setState((prev) => ({
          ...prev,
          isSubmitting: true,
          errorMessage: null,
          infoMessage: null,
        }));

        const action =
          challenge.purpose === 'PASSWORD_RESET'
            ? useCases.resetPasswordUseCase.execute({
                email: challenge.email,
                code: state.otpCode,
                newPassword: state.newPassword,
                confirmPassword: state.confirmPassword,
              })
            : useCases.verifyOtpUseCase.execute({
                email: challenge.email,
                purpose: challenge.purpose,
                code: state.otpCode,
              });

        action
          .then((session) => {
            setState((prev) => ({
              ...prev,
              isSubmitting: false,
              session,
              infoMessage: `Verified and signed in as ${session.user.email}.`,
            }));
            onAuthenticated?.(session);
          })
          .catch((err: unknown) => {
            setState((prev) => ({
              ...prev,
              isSubmitting: false,
              errorMessage:
                err instanceof Error ? err.message : 'Verification failed.',
            }));
          });
        return;
      }

      if (intent.type === 'SUBMIT_RESEND_OTP') {
        const challenge = state.challenge;
        if (!challenge || state.resendCooldownSec > 0) return;

        setState((prev) => ({
          ...prev,
          isSubmitting: true,
          errorMessage: null,
        }));

        useCases.resendOtpUseCase
          .execute(challenge.email, challenge.purpose)
          .then((res) => {
            setState((prev) => ({
              ...prev,
              isSubmitting: false,
              resendCooldownSec: 60,
              infoMessage: res.message,
            }));
          })
          .catch((err: unknown) => {
            setState((prev) => ({
              ...prev,
              isSubmitting: false,
              errorMessage:
                err instanceof Error ? err.message : 'Could not resend code.',
            }));
          });
        return;
      }

      setState((prev) => {
        switch (intent.type) {
          case 'SWITCH_MODE':
            return {
              ...prev,
              mode: intent.mode,
              errorMessage: null,
              infoMessage: null,
            };
          case 'TOGGLE_SHOW_PASSWORD':
            return { ...prev, showPassword: !prev.showPassword };
          case 'UPDATE_LOGIN_FIELD':
            return {
              ...prev,
              loginFields: {
                ...prev.loginFields,
                [intent.field]: intent.value,
              },
            };
          case 'UPDATE_SIGNUP_FIELD':
            return {
              ...prev,
              signupFields: {
                ...prev.signupFields,
                [intent.field]: intent.value,
              },
            };
          case 'UPDATE_FORGOT_EMAIL':
            return { ...prev, forgotEmail: intent.email };
          case 'UPDATE_OTP_CODE':
            return {
              ...prev,
              otpCode: intent.code.replace(/\D/g, '').slice(0, 6),
            };
          case 'UPDATE_NEW_PASSWORD':
            return { ...prev, newPassword: intent.password };
          case 'UPDATE_CONFIRM_PASSWORD':
            return { ...prev, confirmPassword: intent.password };
          case 'TICK_RESEND_COOLDOWN':
            return {
              ...prev,
              resendCooldownSec: Math.max(0, prev.resendCooldownSec - 1),
            };
        }
      });
    },
    [
      onAuthenticated,
      state.challenge,
      state.confirmPassword,
      state.forgotEmail,
      state.loginFields,
      state.newPassword,
      state.otpCode,
      state.resendCooldownSec,
      state.signupFields,
      useCases,
    ]
  );

  return { state, dispatch };
}
