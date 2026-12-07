export function evaluatePasswordStrength(password) {
    const rules = [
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
export function validatePasswordOrThrow(password) {
    const report = evaluatePasswordStrength(password);
    const firstUnmet = report.rules.find((r) => !r.met);
    if (firstUnmet) {
        throw new Error(`Password requirement missing: ${firstUnmet.label}.`);
    }
}
