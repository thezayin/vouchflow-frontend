import { OtpPurpose } from '../entities/AuthModels';
import { AuthRepository } from '../repositories/AuthRepository';
export declare class ResendOtpUseCase {
    private readonly authRepository;
    constructor(authRepository: AuthRepository);
    execute(rawEmail: string, purpose: OtpPurpose, turnstileToken?: string): Promise<{
        message: string;
    }>;
}
