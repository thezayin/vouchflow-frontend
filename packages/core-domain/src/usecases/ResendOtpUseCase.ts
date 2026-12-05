import { OtpPurpose } from '../entities/AuthModels';
import { AuthRepository } from '../repositories/AuthRepository';

export class ResendOtpUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  execute(
    rawEmail: string,
    purpose: OtpPurpose,
    turnstileToken?: string
  ): Promise<{ message: string }> {
    const email = rawEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return Promise.reject(new Error('Please enter a valid email address.'));
    }
    return this.authRepository.resendCode(email, purpose, turnstileToken);
  }
}
