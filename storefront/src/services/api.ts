import type { ApiResponse, HealthStatus } from '@fashion-store/shared';
import { siteConfig } from '../config/site';

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${siteConfig.apiBaseUrl}${path}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    credentials: 'include',
    signal,
  });

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.success) {
    const message = !payload.success ? payload.error.message : 'Unable to reach service.';
    throw new Error(message);
  }

  return payload.data;
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthStatus> {
  return apiGet<HealthStatus>('/health', signal);
}
