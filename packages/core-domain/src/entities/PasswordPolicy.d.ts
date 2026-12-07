export interface PasswordRuleStatus {
    readonly id: 'minLength' | 'uppercase' | 'digit' | 'special';
    readonly label: string;
    readonly met: boolean;
}
export interface PasswordStrengthReport {
    readonly rules: readonly PasswordRuleStatus[];
    readonly metCount: number;
    readonly totalRules: number;
    readonly isValid: boolean;
}
export declare function evaluatePasswordStrength(password: string): PasswordStrengthReport;
export declare function validatePasswordOrThrow(password: string): void;
