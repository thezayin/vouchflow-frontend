import { SignupPayload, VerificationChallenge } from '../entities/AuthModels';
import { AuthRepository } from '../repositories/AuthRepository';
export declare class SignupUseCase {
    private readonly authRepository;
    constructor(authRepository: AuthRepository);
    execute(payload: SignupPayload): Promise<VerificationChallenge>;
}
