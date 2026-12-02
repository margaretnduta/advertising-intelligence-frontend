
import { apiRequest } from './client';
import type { User } from '../types';

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: User;
}

type ApiPayload = Record<string, unknown>;

function extractPayload(response: unknown): ApiPayload {
  if (!response || typeof response !== 'object') {
    throw new Error('Received an unexpected response. Please try again.');
  }

  const root = response as ApiPayload;

  if (root.data && typeof root.data === 'object') {
    return root.data as ApiPayload;
  }

  return root;
}

function normalizeUser(response: unknown): User {
  const payload = extractPayload(response);

  // Laravel's /api/user endpoint returns { user: {...} }.
  const rawUser =
    payload.user && typeof payload.user === 'object'
      ? (payload.user as ApiPayload)
      : payload;

  if (
    !rawUser.id ||
    !rawUser.name ||
    !rawUser.role ||
    !['admin', 'administrator', 'employee'].includes(
      String(rawUser.role).toLowerCase()
    )
  ) {
    throw new Error(
      'Unable to load your account profile. Please try again.'
    );
  }

  const hasIsActive = rawUser.is_active !== undefined && rawUser.is_active !== null;
  const resolvedIsActive = hasIsActive
    ? rawUser.is_active === true ||
      rawUser.is_active === 1 ||
      rawUser.is_active === '1'
    : rawUser.status !== undefined && rawUser.status !== null
      ? String(rawUser.status).toLowerCase() === 'active'
      : true;

  return {
    ...rawUser,
    id: Number(rawUser.id),
    name: String(rawUser.name),
    username: rawUser.username ? String(rawUser.username) : null,
    email: rawUser.email ? String(rawUser.email) : null,
    role: String(rawUser.role).toLowerCase() as User['role'],
    is_active: resolvedIsActive,
    status: resolvedIsActive ? 'active' : 'inactive',
  } as User;
}

export async function login(
  credentials: LoginCredentials
): Promise<LoginResult> {
  const response = await apiRequest<unknown>('/login', {
    method: 'POST',
    body: {
      username: credentials.username,
      password: credentials.password,
    },
    skipUnauthorizedRedirect: true,
  });

  const payload = extractPayload(response);

  const token = String(
    payload.token ??
    payload.access_token ??
    payload.plainTextToken ??
    ''
  );

  if (!token) {
    throw new Error('Unable to complete sign in. Please try again.');
  }

  const user = normalizeUser(payload);

  return { token, user };
}

export async function fetchCurrentUser(): Promise<User> {
  const response = await apiRequest<unknown>('/user', {
    method: 'GET',
    skipUnauthorizedRedirect: true,
  });

  return normalizeUser(response);
}

export async function logout(): Promise<void> {
  await apiRequest('/logout', {
    method: 'POST',
    skipUnauthorizedRedirect: true,
  });
}
