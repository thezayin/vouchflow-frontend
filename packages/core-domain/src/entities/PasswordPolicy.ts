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

export function evaluatePasswordStrength(
  password: string
): PasswordStrengthReport {
  const rules: PasswordRuleStatus[] = [
    {
      id: 'minLength',
      label: 'At least 8 characters',
      met: password.length >= 8,
    },
    {
      id: 'uppercase',
      label: 'One uppercase letter (A–Z)',
      met: /[A-Z]/.test(password),
    },
    {
      id: 'digit',
      label: 'One number (0–9)',
      met: /[0-9]/.test(password),
    },
    {
      id: 'special',
      label: 'One special character (!@#$...)',
      met: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const metCount = rules.filter((r) => r.met).length;

  return {
    rules,
    metCount,
    totalRules: rules.length,
    isValid: metCount === rules.length,
  };
}

export function validatePasswordOrThrow(password: string): void {
  const report = evaluatePasswordStrength(password);
  const firstUnmet = report.rules.find((r) => !r.met);
  if (firstUnmet) {
    throw new Error(`Password requirement missing: ${firstUnmet.label}.`);
  }
}
