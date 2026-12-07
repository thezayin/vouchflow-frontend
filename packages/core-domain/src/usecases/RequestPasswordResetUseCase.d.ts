import { VerificationChallenge } from '../entities/AuthModels';
import { AuthRepository } from '../repositories/AuthRepository';
export declare class RequestPasswordResetUseCase {
    private readonly authRepository;
    constructor(authRepository: AuthRepository);
    execute(rawEmail: string, turnstileToken?: string): Promise<VerificationChallenge>;
}
