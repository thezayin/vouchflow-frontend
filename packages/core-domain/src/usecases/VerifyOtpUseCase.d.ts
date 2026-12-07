import { AuthSession, VerifyOtpPayload } from '../entities/AuthModels';
import { AuthRepository } from '../repositories/AuthRepository';
export declare class VerifyOtpUseCase {
    private readonly authRepository;
    constructor(authRepository: AuthRepository);
    execute(payload: VerifyOtpPayload): Promise<AuthSession>;
}
