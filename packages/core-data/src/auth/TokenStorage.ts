const STORAGE_KEY = 'vf_jwt_token';

export class TokenStorage {
  getToken(): string | null {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  setToken(token: string): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, token);
    } catch {
      // Ignore storage quota / private mode failures
    }
  }

  clearToken(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
}
