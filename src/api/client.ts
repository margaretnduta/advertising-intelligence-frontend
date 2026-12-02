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

const TECHNICAL_ERROR_PATTERNS = [
  /sqlstate/i,
  /pdoexception/i,
  /queryexception/i,
  /illuminate\\/i,
  /\blaravel\b/i,
  /\bsymfony\b/i,
  /vendor\//i,
  /\.php\b/i,
  /stack trace/i,
  /syntax error/i,
  /call to undefined/i,
  /undefined array key/i,
  /trying to get property/i,
  /internal server error/i,
  /integrity constraint/i,
  /foreign key constraint/i,
  /unknown column/i,
  /column .* not found/i,
  /table .* doesn'?t exist/i,
  /route \[[^\]]+\]/i,
  /\bcontroller@/i,
  /\bapi endpoint\b/i,
  /\bdatabase\b/i,
  /\bexception\b/i,
  /<!doctype|<html|<body/i,
  /failed to fetch/i,
  /networkerror/i,
  /load failed/i,
  /typeerror:|referenceerror:|syntaxerror:/i,
];

export function isTechnicalErrorMessage(message: string): boolean {
  const trimmed = message.trim();
  if (!trimmed) return true;
  if (trimmed.length > 260) return true;
  return TECHNICAL_ERROR_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function sanitizeUserErrorMessage(
  rawMessage: unknown,
  fallback = 'Unable to complete your request. Please try again.'
): string {
  if (typeof rawMessage !== 'string') return fallback;
  const trimmed = rawMessage.trim();
  if (!trimmed || isTechnicalErrorMessage(trimmed)) {
    return fallback;
  }
  return trimmed;
}

export function toUserFriendlyErrorMessage(
  error: unknown,
  fallback = 'Unable to complete your request. Please try again.'
): string {
  if (error instanceof ApiError) {
    return sanitizeUserErrorMessage(error.message, fallback);
  }
  if (error instanceof Error) {
    return sanitizeUserErrorMessage(error.message, fallback);
  }
  if (typeof error === 'string') {
    return sanitizeUserErrorMessage(error, fallback);
  }
  return fallback;
}

function sanitizeFieldErrors(
  errors?: Record<string, string[]>
): Record<string, string[]> | undefined {
  if (!errors || typeof errors !== 'object') return undefined;
  const cleaned: Record<string, string[]> = {};
  for (const [key, list] of Object.entries(errors)) {
    if (!Array.isArray(list) || list.length === 0) continue;
    cleaned[key] = list.map((msg) =>
      sanitizeUserErrorMessage(msg, 'Please enter a valid value.')
    );
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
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

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(body !== undefined && !isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(inMemoryToken ? { Authorization: `Bearer ${inMemoryToken}` } : {}),
    ...(customHeaders as Record<string, string> | undefined),
  };

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers,
      body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch (networkErr) {
    console.error('[API Network Error]', normalizedPath, networkErr);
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

    console.error('[API Error]', response.status, normalizedPath, parsedBody);

    if (response.status === 401) {
      if (!skipUnauthorizedRedirect && unauthorizedHandler) {
        unauthorizedHandler();
      }
      throw new ApiError(
        sanitizeUserErrorMessage(
          bodyObj.message,
          'Your session has expired. Please sign in again.'
        ),
        {
          status: 401,
        }
      );
    }

    if (response.status === 403) {
      throw new ApiError(
        sanitizeUserErrorMessage(
          bodyObj.message,
          'You do not have permission to perform this action.'
        ),
        {
          status: 403,
        }
      );
    }

    if (response.status === 404 || response.status === 501) {
      throw new ApiError(
        'This information is currently unavailable. Please check back shortly.',
        {
          status: response.status,
          isIntegrationPending: true,
        }
      );
    }

    if (response.status === 422) {
      const cleanedErrors = sanitizeFieldErrors(bodyObj.errors);
      throw new ApiError(
        sanitizeUserErrorMessage(
          bodyObj.message,
          'Please review the highlighted fields and try again.'
        ),
        {
          status: 422,
          errors: cleanedErrors,
        }
      );
    }

    if (response.status >= 500) {
      throw new ApiError(
        'The service is temporarily unavailable. Please try again shortly.',
        {
          status: response.status,
        }
      );
    }

    throw new ApiError(
      sanitizeUserErrorMessage(
        bodyObj.message,
        'Unable to complete your request. Please try again.'
      ),
      {
        status: response.status,
        errors: sanitizeFieldErrors(bodyObj.errors),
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
