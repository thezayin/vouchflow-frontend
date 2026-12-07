import { AuthRepository, AuthSession, LoginCredentials, OtpPurpose, ResetPasswordPayload, SignupPayload, VerificationChallenge, VerifyOtpPayload } from '@vouchflow/core-domain';
import { TokenStorage } from '../auth/TokenStorage';
export declare class HttpAuthRepository implements AuthRepository {
    private readonly tokenStorage;
    constructor(tokenStorage?: TokenStorage);
    login(credentials: LoginCredentials): Promise<VerificationChallenge>;
    signup(payload: SignupPayload): Promise<VerificationChallenge>;
    verifyCode(payload: VerifyOtpPayload): Promise<AuthSession>;
    resendCode(email: string, purpose: OtpPurpose): Promise<{
        message: string;
    }>;
    requestPasswordReset(email: string): Promise<VerificationChallenge>;
    resetPassword(payload: ResetPasswordPayload): Promise<AuthSession>;
    restoreSession(): Promise<AuthSession | null>;
    logout(): void;
}
