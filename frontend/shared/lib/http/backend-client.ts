import 'server-only';

/**
 * Thin fetch wrapper around the .NET backend (backend/src/Modules.Api).
 * Centralized here so the base URL, headers, and error handling are
 * consistent for every repository adapter in `application/`.
 */

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:5080';

export interface BackendRequestOptions {
  readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly body?: unknown;
  readonly signal?: AbortSignal;
  readonly cache?: RequestCache;
  readonly organizationId?: string;
}

export class BackendRequestError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'BackendRequestError';
  }
}

export async function backendFetch<TResponse>(path: string, options: BackendRequestOptions = {}): Promise<TResponse> {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.organizationId ? { 'X-Organization-Id': options.organizationId } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
    cache: options.cache ?? 'no-store',
  });

  if (!response.ok) {
    const text = await response.text().catch(() => response.statusText);
    throw new BackendRequestError(response.status, text || response.statusText);
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  return (await response.json()) as TResponse;
}
