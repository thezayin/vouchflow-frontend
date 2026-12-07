import { LoginCredentials, VerificationChallenge } from '../entities/AuthModels';
import { AuthRepository } from '../repositories/AuthRepository';
export declare class LoginUseCase {
    private readonly authRepository;
    constructor(authRepository: AuthRepository);
    execute(credentials: LoginCredentials): Promise<VerificationChallenge>;
}
