export const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');

export class ApiError extends Error {
  public readonly status: number;
  public readonly errors?: Record<string, string[]>;
  public readonly isNetworkError: boolean;
  public readonly isIntegrationPending: boolean;

  constructor(
    message: string,
    options: {
      status?: number;
      errors?: Record<string, string[]>;
      isNetworkError?: boolean;
      isIntegrationPending?: boolean;
    } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status ?? 0;
    this.errors = options.errors;
    this.isNetworkError = options.isNetworkError ?? false;
    this.isIntegrationPending = options.isIntegrationPending ?? false;
  }
}

let inMemoryToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function buildQueryString(params?: Record<string, unknown>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  params?: Record<string, unknown>;
  skipUnauthorizedRedirect?: boolean;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    body,
    params,
    headers: customHeaders,
    skipUnauthorizedRedirect = false,
    ...rest
  } = options;

  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${normalizedPath}${buildQueryString(params)}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(inMemoryToken ? { Authorization: `Bearer ${inMemoryToken}` } : {}),
    ...(customHeaders as Record<string, string> | undefined),
  };

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to connect to the server. Please check your connection and try again.',
      {
        status: 0,
        isNetworkError: true,
      }
    );
  }

  let parsedBody: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      parsedBody = await response.json();
    } catch {
      parsedBody = null;
    }
  } else {
    const text = await response.text().catch(() => '');
    parsedBody = text ? { message: text } : null;
  }

  if (!response.ok) {
    const bodyObj = (parsedBody && typeof parsedBody === 'object' ? parsedBody : {}) as {
      message?: string;
      errors?: Record<string, string[]>;
    };

    if (response.status === 401) {
      if (!skipUnauthorizedRedirect && unauthorizedHandler) {
        unauthorizedHandler();
      }
      throw new ApiError(bodyObj.message || 'Your session has expired. Please sign in again.', {
        status: 401,
      });
    }

    if (response.status === 404 || response.status === 501) {
      // Mask raw 404/501 messages (e.g. route-not-found details) from user-facing UI.
      throw new ApiError(
        'This information is currently unavailable. Please try again later.',
        {
          status: response.status,
          isIntegrationPending: true,
        }
      );
    }

    if (response.status === 422) {
      throw new ApiError(bodyObj.message || 'Validation failed. Please review the form fields.', {
        status: 422,
        errors: bodyObj.errors,
      });
    }

    throw new ApiError(
      bodyObj.message || 'Something went wrong while processing your request. Please try again.',
      {
        status: response.status,
        errors: bodyObj.errors,
      }
    );
  }

  return parsedBody as T;
}

export function normalizePaginatedResponse<T>(
  raw: unknown,
  fallbackPage = 1,
  fallbackPerPage = 15
): { data: T[]; meta: { current_page: number; last_page: number; per_page: number; total: number; from?: number | null; to?: number | null } } {
  if (Array.isArray(raw)) {
    return {
      data: raw as T[],
      meta: {
        current_page: 1,
        last_page: 1,
        per_page: raw.length || fallbackPerPage,
        total: raw.length,
        from: raw.length ? 1 : 0,
        to: raw.length,
      },
    };
  }

  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const items = Array.isArray(obj.data) ? (obj.data as T[]) : [];
  const metaObj = (obj.meta && typeof obj.meta === 'object' ? obj.meta : obj) as Record<string, unknown>;

  return {
    data: items,
    meta: {
      current_page: Number(metaObj.current_page ?? fallbackPage),
      last_page: Number(metaObj.last_page ?? 1),
      per_page: Number(metaObj.per_page ?? fallbackPerPage),
      total: Number(metaObj.total ?? items.length),
      from: metaObj.from !== undefined ? (metaObj.from as number | null) : items.length ? 1 : 0,
      to: metaObj.to !== undefined ? (metaObj.to as number | null) : items.length,
    },
  };
}
