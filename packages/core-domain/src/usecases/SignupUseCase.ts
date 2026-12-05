import { SignupPayload, VerificationChallenge } from '../entities/AuthModels';
import { validatePasswordOrThrow } from '../entities/PasswordPolicy';
import { AuthRepository } from '../repositories/AuthRepository';

export class SignupUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  execute(payload: SignupPayload): Promise<VerificationChallenge> {
    const name = payload.name.trim();
    const email = payload.email.trim().toLowerCase();
    const businessName = payload.businessName.trim();
    const reviewUrl = payload.reviewUrl.trim();

    if (!name) {
      return Promise.reject(new Error('Owner full name is required.'));
    }
    if (!email || !email.includes('@')) {
      return Promise.reject(new Error('Please enter a valid email address.'));
    }

    try {
      validatePasswordOrThrow(payload.password);
    } catch (err) {
      return Promise.reject(err);
    }

    if (
      payload.confirmPassword !== undefined &&
      payload.password !== payload.confirmPassword
    ) {
      return Promise.reject(
        new Error('Password and confirm password do not match.')
      );
    }

    if (!businessName) {
      return Promise.reject(new Error('Business name is required.'));
    }
    if (!reviewUrl.startsWith('http://') && !reviewUrl.startsWith('https://')) {
      return Promise.reject(
        new Error('Review destination URL must start with http:// or https://.')
      );
    }
    if (payload.cooldownDays < 1 || payload.cooldownDays > 365) {
      return Promise.reject(
        new Error('Cooldown window must be between 1 and 365 days.')
      );
    }

    const { confirmPassword: _ignored, turnstileToken, ...apiPayload } = payload;

    return this.authRepository.signup({
      ...apiPayload,
      name,
      email,
      businessName,
      reviewUrl,
      ...(turnstileToken ? { turnstileToken } : {}),
    });
  }
}
