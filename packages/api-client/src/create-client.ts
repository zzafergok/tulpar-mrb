import type { EndpointContract } from '@tulpar/contracts';
import type { z, ZodTypeAny } from 'zod';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly requestId?: string;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  getAccessToken?: () => Promise<string | null> | string | null;
  getLocale?: () => string;
  getRequestId?: () => string;
  refreshAccessToken?: () => Promise<string | null>;
}

type InferOrUndefined<T> = T extends ZodTypeAny ? z.infer<T> : undefined;

export interface RequestInput<E extends EndpointContract> {
  params?: InferOrUndefined<E['params']>;
  query?: InferOrUndefined<E['query']>;
  body?: InferOrUndefined<E['body']>;
  idempotencyKey?: string;
  skipAuth?: boolean;
}

function resolveUrl(
  baseUrl: string,
  path: string,
  params?: Record<string, unknown>,
  query?: Record<string, unknown>,
): string {
  let interpolated = path;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      interpolated = interpolated.replace(`:${k}`, encodeURIComponent(String(v)));
    }
  }

  const normalizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const search = new URLSearchParams();
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) {
        search.set(k, String(v));
      }
    }
  }
  const qs = search.toString();
  return `${normalizedBase}${interpolated}${qs ? `?${qs}` : ''}`;
}

export function createEndpointCaller(config: ApiClientConfig) {
  const fetchFn = config.fetchImpl ?? globalThis.fetch;
  const timeoutMs = config.timeoutMs ?? 15_000;

  async function execute<E extends EndpointContract>(
    endpoint: E,
    input: RequestInput<E> = {},
    retried = false,
  ): Promise<z.infer<E['response']>> {
    const parsedBody = endpoint.body && input.body ? endpoint.body.parse(input.body) : input.body;
    const parsedParams =
      endpoint.params && input.params
        ? (endpoint.params.parse(input.params) as Record<string, unknown>)
        : undefined;
    const parsedQuery =
      endpoint.query && input.query
        ? (endpoint.query.parse(input.query) as Record<string, unknown>)
        : undefined;

    const url = resolveUrl(config.baseUrl, endpoint.path, parsedParams, parsedQuery);
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Accept-Language': config.getLocale?.() ?? 'tr',
      'x-request-id':
        config.getRequestId?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    };

    if (parsedBody !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (input.idempotencyKey) {
      headers['Idempotency-Key'] = input.idempotencyKey;
    }

    if (!input.skipAuth && config.getAccessToken) {
      const token = await config.getAccessToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchFn(url, {
        method: endpoint.method,
        headers,
        body: parsedBody !== undefined ? JSON.stringify(parsedBody) : undefined,
        signal: controller.signal,
      });

      if (response.status === 401 && !retried && !input.skipAuth && config.refreshAccessToken) {
        const refreshed = await config.refreshAccessToken();
        if (refreshed) {
          return execute(endpoint, input, true);
        }
      }

      const text = await response.text();
      const json = text ? (JSON.parse(text) as Record<string, unknown>) : {};

      if (!response.ok) {
        const errObj = (json.error ?? {}) as Record<string, unknown>;
        throw new ApiClientError({
          status: response.status,
          code: typeof errObj.code === 'string' ? errObj.code : 'HTTP_ERROR',
          message: typeof errObj.message === 'string' ? errObj.message : `HTTP ${response.status}`,
          details: errObj.details,
          requestId: typeof json.requestId === 'string' ? json.requestId : undefined,
        });
      }

      return endpoint.response.parse(json) as z.infer<E['response']>;
    } finally {
      clearTimeout(timer);
    }
  }

  return function call<E extends EndpointContract>(endpoint: E) {
    return (input?: RequestInput<E>) => execute(endpoint, input);
  };
}
