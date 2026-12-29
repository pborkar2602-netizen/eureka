export function getApiBaseUrl(): string {
  const env = (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env;
  const raw = env?.VITE_API_URL?.trim();
  if (raw) {
    return raw.replace(/\/+$/, '');
  }
  return 'http://127.0.0.1:8000';
}

export const API_BASE_URL = getApiBaseUrl();
