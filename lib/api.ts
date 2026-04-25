import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { useAppStore } from '../stores/useAppStore';

const extra = Constants.expoConfig?.extra as { apiUrl?: string } | undefined;
const DEFAULT_API_PORT = '3000';

function getExpoHost(): string | null {
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) return null;
  return hostUri.split(':')[0] ?? null;
}

function normalizeDevApiUrl(url: string): string {
  if (!__DEV__) return url;

  try {
    const parsed = new URL(url);
    const isLoopback =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (!isLoopback) return url;

    const expoHost = getExpoHost();
    if (Constants.isDevice && expoHost) {
      parsed.hostname = expoHost;
    } else if (Platform.OS === 'android') {
      parsed.hostname = '10.0.2.2';
    }
    return parsed.toString().replace(/\/$/, '');
  } catch {
    return url;
  }
}

function getDefaultDevApiUrl(): string | null {
  if (!__DEV__) return null;

  const expoHost = getExpoHost();
  if (Constants.isDevice && expoHost) {
    return `http://${expoHost}:${DEFAULT_API_PORT}`;
  }
  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${DEFAULT_API_PORT}`;
  }
  return `http://localhost:${DEFAULT_API_PORT}`;
}

export function getApiBaseUrl(): string | null {
  const fromOverride = useAppStore.getState().devApiBaseUrlOverride;
  if (__DEV__ && fromOverride && fromOverride.length > 0) {
    return normalizeDevApiUrl(fromOverride.replace(/\/$/, ''));
  }

  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv && fromEnv.length > 0) {
    return normalizeDevApiUrl(fromEnv.replace(/\/$/, ''));
  }
  const fromExtra = extra?.apiUrl;
  if (fromExtra && fromExtra.length > 0) {
    return normalizeDevApiUrl(fromExtra.replace(/\/$/, ''));
  }
  return getDefaultDevApiUrl();
}

export function getApiConnectionHelp(): string {
  const base = getApiBaseUrl();
  if (!base) {
    return 'API URL is not configured.';
  }
  return `Trying ${base}. On a physical Android device, this must be your computer's Wi-Fi IP and backend port, for example http://10.0.0.99:3000.`;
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
