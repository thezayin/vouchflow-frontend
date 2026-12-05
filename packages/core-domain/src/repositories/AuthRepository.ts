import {
  AuthSession,
  LoginCredentials,
  ResetPasswordPayload,
  SignupPayload,
  VerificationChallenge,
  VerifyOtpPayload,
} from '../entities/AuthModels';

export interface AuthRepository {
  login(credentials: LoginCredentials): Promise<VerificationChallenge>;
  signup(payload: SignupPayload): Promise<VerificationChallenge>;
  verifyCode(payload: VerifyOtpPayload): Promise<AuthSession>;
  resendCode(
    email: string,
    purpose: 'SIGNUP_VERIFY' | 'LOGIN_VERIFY' | 'PASSWORD_RESET',
    turnstileToken?: string
  ): Promise<{ message: string }>;
  requestPasswordReset(email: string, turnstileToken?: string): Promise<VerificationChallenge>;
  resetPassword(payload: ResetPasswordPayload): Promise<AuthSession>;
  restoreSession(): Promise<AuthSession | null>;
  logout(): void;
}
