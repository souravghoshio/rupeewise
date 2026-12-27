import { API_URL } from '@/constants/config';
import { useSessionStore } from '@/store/session-store';

// Neon wakes from idle on the first request, which can take a few seconds.
const TIMEOUT_MS = 20_000;

type FieldError = { field: string; message: string };

export class ApiError extends Error {
  constructor(
    /** HTTP status, or 0 when the API could not be reached. */
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: FieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  timeoutMs?: number;
};

/** The one place that talks to the network. Every failure is thrown as an ApiError. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, timeoutMs = TIMEOUT_MS } = options;
  const token = useSessionStore.getState().token;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  let payload: any;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await response.text();
    payload = text ? parseJson(text) : undefined;
  } catch {
    throw new ApiError(
      0,
      'network_error',
      'Could not reach RupeeWise. Check your connection and try again.',
    );
  } finally {
    clearTimeout(timer);
  }

  if (response.ok) return payload as T;

  // The saved login has expired. Ignore it if the user has logged in again meanwhile.
  if (response.status === 401 && token && useSessionStore.getState().token === token) {
    await useSessionStore.getState().end();
  }
  const error = payload?.error;
  throw new ApiError(
    response.status,
    error?.code ?? 'unknown_error',
    error?.message ?? 'Something went wrong. Please try again.',
    error?.fields ?? [],
  );
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
