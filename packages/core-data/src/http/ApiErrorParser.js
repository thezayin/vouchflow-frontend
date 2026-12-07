export class ApiHttpError extends Error {
    statusCode;
    code;
    constructor(statusCode, code, message) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.name = 'ApiHttpError';
    }
}
const unauthorizedListeners = new Set();
const PUBLIC_AUTH_PATHS = [
    '/api/auth/login',
    '/api/auth/signup',
    '/api/auth/verify-code',
    '/api/auth/reset-password',
];
export function subscribeUnauthorized(listener) {
    unauthorizedListeners.add(listener);
    return () => {
        unauthorizedListeners.delete(listener);
    };
}
function isPublicAuthUrl(url) {
    return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}
export async function parseApiError(response) {
    if (response.status === 401 && !isPublicAuthUrl(response.url || '')) {
        unauthorizedListeners.forEach((listener) => listener());
    }
    try {
        const data = (await response.json());
        const message = typeof data.message === 'string'
            ? data.message
            : `Request failed with status ${response.status}`;
        const code = typeof data.code === 'string' ? data.code : 'API_ERROR';
        return new ApiHttpError(response.status, code, message);
    }
    catch {
        return new ApiHttpError(response.status, 'API_ERROR', `Request failed with status ${response.status}`);
    }
}
