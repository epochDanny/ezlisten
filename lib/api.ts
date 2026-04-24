import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra as { apiUrl?: string } | undefined;

export function getApiBaseUrl(): string | null {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv && fromEnv.length > 0) return fromEnv.replace(/\/$/, '');
  const fromExtra = extra?.apiUrl;
  if (fromExtra && fromExtra.length > 0) return fromExtra.replace(/\/$/, '');
  return null;
}

export async function apiFetch(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<Response> {
  const base = getApiBaseUrl();
  if (!base) throw new Error('API URL not configured');
  const { token, headers, ...rest } = options;
  const h = new Headers(headers);
  h.set('Accept', 'application/json');
  if (token) h.set('Authorization', `Bearer ${token}`);
  return fetch(`${base}${path.startsWith('/') ? path : `/${path}`}`, {
    ...rest,
    headers: h,
  });
}
