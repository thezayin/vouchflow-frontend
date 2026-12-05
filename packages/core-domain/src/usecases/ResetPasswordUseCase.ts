import { AuthSession, ResetPasswordPayload } from '../entities/AuthModels';
import { validatePasswordOrThrow } from '../entities/PasswordPolicy';
import { AuthRepository } from '../repositories/AuthRepository';

export interface ResetPasswordCommand extends ResetPasswordPayload {
  readonly confirmPassword: string;
}

export class ResetPasswordUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  execute(payload: ResetPasswordCommand): Promise<AuthSession> {
    const email = payload.email.trim().toLowerCase();
    const code = payload.code.replace(/\s+/g, '');

    if (!email || !email.includes('@')) {
      return Promise.reject(new Error('Missing account email address.'));
    }
    if (!/^\d{6}$/.test(code)) {
      return Promise.reject(
        new Error('Please enter the 6-digit reset code sent to your email.')
      );
    }

    try {
      validatePasswordOrThrow(payload.newPassword);
    } catch (err) {
      return Promise.reject(err);
    }

    if (payload.newPassword !== payload.confirmPassword) {
      return Promise.reject(
        new Error('New password and confirm password do not match.')
      );
    }

    return this.authRepository.resetPassword({
      email,
      code,
      newPassword: payload.newPassword,
    });
  }
}
