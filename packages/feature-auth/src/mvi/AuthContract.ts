import {
  AuthSession,
  DefaultChannel,
  VerificationChallenge,
} from '@vouchflow/core-domain';

export type AuthMode = 'login' | 'signup' | 'forgot' | 'verify';

export interface LoginFormFields {
  readonly email: string;
  readonly password: string;
}

export interface SignupFormFields {
  readonly name: string;
  readonly email: string;
  readonly password: string;
  readonly confirmPassword: string;
  readonly businessName: string;
  readonly reviewUrl: string;
  readonly defaultChannel: DefaultChannel;
  readonly cooldownDays: number;
}

export interface AuthState {
  readonly mode: AuthMode;
  readonly showPassword: boolean;
  readonly loginFields: LoginFormFields;
  readonly signupFields: SignupFormFields;
  readonly forgotEmail: string;
  readonly challenge: VerificationChallenge | null;
  readonly otpCode: string;
  readonly newPassword: string;
  readonly confirmPassword: string;
  readonly resendCooldownSec: number;
  readonly isSubmitting: boolean;
  readonly errorMessage: string | null;
  readonly infoMessage: string | null;
  readonly session: AuthSession | null;
}

export type AuthIntent =
  | { readonly type: 'SWITCH_MODE'; readonly mode: AuthMode }
  | { readonly type: 'TOGGLE_SHOW_PASSWORD' }
  | {
      readonly type: 'UPDATE_LOGIN_FIELD';
      readonly field: keyof LoginFormFields;
      readonly value: string;
    }
  | {
      readonly type: 'UPDATE_SIGNUP_FIELD';
      readonly field: keyof SignupFormFields;
      readonly value: string | number;
    }
  | { readonly type: 'UPDATE_FORGOT_EMAIL'; readonly email: string }
  | { readonly type: 'UPDATE_OTP_CODE'; readonly code: string }
  | { readonly type: 'UPDATE_NEW_PASSWORD'; readonly password: string }
  | { readonly type: 'UPDATE_CONFIRM_PASSWORD'; readonly password: string }
  | { readonly type: 'TICK_RESEND_COOLDOWN' }
  | { readonly type: 'SUBMIT_LOGIN' }
  | { readonly type: 'SUBMIT_SIGNUP' }
  | { readonly type: 'SUBMIT_FORGOT_PASSWORD' }
  | { readonly type: 'SUBMIT_VERIFY_OTP' }
  | { readonly type: 'SUBMIT_RESEND_OTP' };
