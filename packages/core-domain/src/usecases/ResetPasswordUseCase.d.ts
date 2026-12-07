import { AuthSession, ResetPasswordPayload } from '../entities/AuthModels';
import { AuthRepository } from '../repositories/AuthRepository';
export interface ResetPasswordCommand extends ResetPasswordPayload {
    readonly confirmPassword: string;
}
export declare class ResetPasswordUseCase {
    private readonly authRepository;
    constructor(authRepository: AuthRepository);
    execute(payload: ResetPasswordCommand): Promise<AuthSession>;
}
