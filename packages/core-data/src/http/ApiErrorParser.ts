export class ApiHttpError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'ApiHttpError';
  }
}

type UnauthorizedListener = () => void;

const unauthorizedListeners = new Set<UnauthorizedListener>();

const PUBLIC_AUTH_PATHS = [
  '/api/auth/login',
  '/api/auth/signup',
  '/api/auth/verify-code',
  '/api/auth/reset-password',
];

export function subscribeUnauthorized(
  listener: UnauthorizedListener
): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function isPublicAuthUrl(url: string): boolean {
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

export async function parseApiError(response: Response): Promise<ApiHttpError> {
  if (response.status === 401 && !isPublicAuthUrl(response.url || '')) {
    unauthorizedListeners.forEach((listener) => listener());
  }

  try {
    const data = (await response.json()) as Record<string, unknown>;
    const message =
      typeof data.message === 'string'
        ? data.message
        : `Request failed with status ${response.status}`;
    const code = typeof data.code === 'string' ? data.code : 'API_ERROR';
    return new ApiHttpError(response.status, code, message);
  } catch {
    return new ApiHttpError(
      response.status,
      'API_ERROR',
      `Request failed with status ${response.status}`
    );
  }
}
