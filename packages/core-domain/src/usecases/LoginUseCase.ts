import { LoginCredentials, VerificationChallenge } from '../entities/AuthModels';
import { AuthRepository } from '../repositories/AuthRepository';

export class LoginUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  execute(credentials: LoginCredentials): Promise<VerificationChallenge> {
    const email = credentials.email.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return Promise.reject(new Error('Please enter a valid email address.'));
    }
    if (!credentials.password) {
      return Promise.reject(new Error('Please enter your password.'));
    }
    return this.authRepository.login({
      email,
      password: credentials.password,
      ...(credentials.turnstileToken ? { turnstileToken: credentials.turnstileToken } : {}),
    });
  }
}
