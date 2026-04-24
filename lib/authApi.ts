import { apiFetch, getApiBaseUrl } from './api';

export type LoginResult = { token: string; email: string };

export async function registerRequest(
  email: string,
  password: string,
): Promise<LoginResult> {
  const base = getApiBaseUrl();
  if (!base) throw new Error('API URL not configured');
  const res = await fetch(`${base}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string }).message ?? res.statusText);
  }
  return res.json() as Promise<LoginResult>;
}

export async function loginRequest(
  email: string,
  password: string,
): Promise<LoginResult> {
  const base = getApiBaseUrl();
  if (!base) throw new Error('API URL not configured');
  const res = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string }).message ?? res.statusText);
  }
  return res.json() as Promise<LoginResult>;
}

export async function putFilterPreferences(
  token: string,
  body: {
    enabledCategories: Record<string, boolean>;
    filterAction: string;
  },
): Promise<void> {
  const res = await apiFetch('/users/filter-preferences', {
    method: 'PUT',
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string }).message ?? res.statusText);
  }
}

export async function putPlayback(
  token: string,
  audiobookId: string,
  body: { currentPositionMs: number; selectedFilters: unknown },
): Promise<void> {
  const res = await apiFetch(`/playback/${audiobookId}`, {
    method: 'PUT',
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string }).message ?? res.statusText);
  }
}
