import { TokenStorage } from '../auth/TokenStorage';
import { parseApiError } from '../http/ApiErrorParser';
export class HttpAuthRepository {
    tokenStorage;
    constructor(tokenStorage = new TokenStorage()) {
        this.tokenStorage = tokenStorage;
    }
    async login(credentials) {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials),
        });
        if (!response.ok) {
            throw await parseApiError(response);
        }
        return (await response.json());
    }
    async signup(payload) {
        const response = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        if (!response.ok) {
            throw await parseApiError(response);
        }
        return (await response.json());
    }
    async verifyCode(payload) {
        const response = await fetch('/api/auth/verify-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        if (!response.ok) {
            throw await parseApiError(response);
        }
        const session = (await response.json());
        if (session.token) {
            this.tokenStorage.setToken(session.token);
        }
        return session;
    }
    async resendCode(email, purpose) {
        const response = await fetch('/api/auth/resend-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, purpose }),
        });
        if (!response.ok) {
            throw await parseApiError(response);
        }
        return (await response.json());
    }
    async requestPasswordReset(email) {
        const response = await fetch('/api/auth/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
        });
        if (!response.ok) {
            throw await parseApiError(response);
        }
        return (await response.json());
    }
    async resetPassword(payload) {
        const response = await fetch('/api/auth/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        if (!response.ok) {
            throw await parseApiError(response);
        }
        const session = (await response.json());
        if (session.token) {
            this.tokenStorage.setToken(session.token);
        }
        return session;
    }
    async restoreSession() {
        const token = this.tokenStorage.getToken();
        if (!token)
            return null;
        const response = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
            this.tokenStorage.clearToken();
            return null;
        }
        const data = (await response.json());
        return {
            token,
            user: data.user,
            business: data.user.business ?? null,
        };
    }
    logout() {
        this.tokenStorage.clearToken();
    }
}
