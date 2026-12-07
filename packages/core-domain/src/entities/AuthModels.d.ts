export type UserRole = 'OWNER' | 'STAFF' | 'SUPER_ADMIN';
export type DefaultChannel = 'SMS' | 'EMAIL' | 'BOTH';
export type OtpPurpose = 'SIGNUP_VERIFY' | 'LOGIN_VERIFY' | 'PASSWORD_RESET';
export interface AuthUser {
    readonly id: string;
    readonly name: string;
    readonly email: string;
    readonly role: UserRole;
    readonly businessId: string | null;
    readonly isVerified?: boolean;
    readonly isSuspended?: boolean;
    readonly suspendedReason?: string | null;
}
export interface AuthBusinessSummary {
    readonly id: string;
    readonly name: string;
    readonly reviewUrl: string;
    readonly defaultChannel: DefaultChannel;
    readonly cooldownDays: number;
}
export interface AuthSession {
    readonly token: string;
    readonly user: AuthUser;
    readonly business: AuthBusinessSummary | null;
}
export interface VerificationChallenge {
    readonly email: string;
    readonly purpose: OtpPurpose;
    readonly message: string;
}
export interface LoginCredentials {
    readonly email: string;
    readonly password: string;
    readonly turnstileToken?: string;
}
export interface SignupPayload {
    readonly name: string;
    readonly email: string;
    readonly password: string;
    readonly confirmPassword?: string;
    readonly businessName: string;
    readonly reviewUrl: string;
    readonly defaultChannel: DefaultChannel;
    readonly cooldownDays: number;
    readonly turnstileToken?: string;
}
export interface VerifyOtpPayload {
    readonly email: string;
    readonly purpose: 'SIGNUP_VERIFY' | 'LOGIN_VERIFY';
    readonly code: string;
}
export interface ResetPasswordPayload {
    readonly email: string;
    readonly code: string;
    readonly newPassword: string;
}
