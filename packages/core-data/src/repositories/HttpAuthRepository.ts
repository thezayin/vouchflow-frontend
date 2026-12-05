import {
  AuthRepository,
  AuthSession,
  LoginCredentials,
  OtpPurpose,
  ResetPasswordPayload,
  SignupPayload,
  VerificationChallenge,
  VerifyOtpPayload,
} from '@vouchflow/core-domain';
import { TokenStorage } from '../auth/TokenStorage';
import { parseApiError } from '../http/ApiErrorParser';

export class HttpAuthRepository implements AuthRepository {
  constructor(private readonly tokenStorage: TokenStorage = new TokenStorage()) {}

  async login(credentials: LoginCredentials): Promise<VerificationChallenge> {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      throw await parseApiError(response);
    }

    return (await response.json()) as VerificationChallenge;
  }

  async signup(payload: SignupPayload): Promise<VerificationChallenge> {
    const response = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw await parseApiError(response);
    }

    return (await response.json()) as VerificationChallenge;
  }

  async verifyCode(payload: VerifyOtpPayload): Promise<AuthSession> {
    const response = await fetch('/api/auth/verify-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw await parseApiError(response);
    }

    const session = (await response.json()) as AuthSession;
    if (session.token) {
      this.tokenStorage.setToken(session.token);
    }
    return session;
  }

  async resendCode(
    email: string,
    purpose: OtpPurpose
  ): Promise<{ message: string }> {
    const response = await fetch('/api/auth/resend-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, purpose }),
    });

    if (!response.ok) {
      throw await parseApiError(response);
    }

    return (await response.json()) as { message: string };
  }

  async requestPasswordReset(email: string): Promise<VerificationChallenge> {
    const response = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      throw await parseApiError(response);
    }

    return (await response.json()) as VerificationChallenge;
  }

  async resetPassword(payload: ResetPasswordPayload): Promise<AuthSession> {
    const response = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw await parseApiError(response);
    }

    const session = (await response.json()) as AuthSession;
    if (session.token) {
      this.tokenStorage.setToken(session.token);
    }
    return session;
  }

  async restoreSession(): Promise<AuthSession | null> {
    const token = this.tokenStorage.getToken();
    if (!token) return null;

    const response = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      this.tokenStorage.clearToken();
      return null;
    }

    const data = (await response.json()) as {
      user: AuthSession['user'] & { business?: AuthSession['business'] };
    };
    return {
      token,
      user: data.user,
      business: data.user.business ?? null,
    };
  }

  logout(): void {
    this.tokenStorage.clearToken();
  }
}
