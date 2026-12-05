import { VerificationChallenge } from '../entities/AuthModels';
import { AuthRepository } from '../repositories/AuthRepository';

export class RequestPasswordResetUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  execute(rawEmail: string, turnstileToken?: string): Promise<VerificationChallenge> {
    const email = rawEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return Promise.reject(new Error('Please enter a valid email address.'));
    }
    return this.authRepository.requestPasswordReset(email, turnstileToken);
  }
}
