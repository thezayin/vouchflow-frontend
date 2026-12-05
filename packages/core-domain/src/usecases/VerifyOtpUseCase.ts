import { AuthSession, VerifyOtpPayload } from '../entities/AuthModels';
import { AuthRepository } from '../repositories/AuthRepository';

export class VerifyOtpUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  execute(payload: VerifyOtpPayload): Promise<AuthSession> {
    const email = payload.email.trim().toLowerCase();
    const code = payload.code.replace(/\s+/g, '');

    if (!email || !email.includes('@')) {
      return Promise.reject(new Error('Missing verification email address.'));
    }
    if (!/^\d{6}$/.test(code)) {
      return Promise.reject(
        new Error('Please enter the 6-digit verification code.')
      );
    }

    return this.authRepository.verifyCode({
      email,
      purpose: payload.purpose,
      code,
    });
  }
}
