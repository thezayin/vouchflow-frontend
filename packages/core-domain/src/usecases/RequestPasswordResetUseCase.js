export class RequestPasswordResetUseCase {
    authRepository;
    constructor(authRepository) {
        this.authRepository = authRepository;
    }
    execute(rawEmail, turnstileToken) {
        const email = rawEmail.trim().toLowerCase();
        if (!email || !email.includes('@')) {
            return Promise.reject(new Error('Please enter a valid email address.'));
        }
        return this.authRepository.requestPasswordReset(email, turnstileToken);
    }
}
