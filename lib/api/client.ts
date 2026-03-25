import type { QueryParams } from "./query"
import { buildQueryString } from "./query"

export interface ApiErrorPayload {
  code: string
  message: string
  details?: unknown
  requestId?: string
}

export interface ApiEnvelope<T> {
  success: boolean
  data: T
  error: ApiErrorPayload | null
  meta: {
    requestId?: string
    timestamp?: string
    [key: string]: unknown
  }
}

interface BackendAuthData {
  accessToken: string
  refreshToken?: string
}

export class ApiClientError extends Error {
  code: string
  status: number
  requestId?: string
  details?: unknown

  constructor(
    message: string,
    params: { code: string; status: number; requestId?: string; details?: unknown },
  ) {
    super(message)
    this.name = "ApiClientError"
    this.code = params.code
    this.status = params.status
    this.requestId = params.requestId
    this.details = params.details
  }
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/v1"
const ACCESS_TOKEN_STORAGE_KEY = "creative_os.backend.access_token"
const REFRESH_TOKEN_STORAGE_KEY = "creative_os.backend.refresh_token"
const ACCESS_STATE_STORAGE_KEY = "creative_os.backend.access_state"
const BACKEND_EXCHANGE_ROUTE = "/frontend/auth/backend/exchange"

let exchangePromise: Promise<string | null> | null = null
let refreshPromise: Promise<string | null> | null = null

type CacheEntry = {
  expiresAt: number
  value: ApiEnvelope<unknown>
}

const inflightGetRequests = new Map<string, Promise<ApiEnvelope<unknown>>>()
const responseCache = new Map<string, CacheEntry>()

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined"
}

function readStorage(key: string): string | null {
  if (!canUseStorage()) return null
  return window.localStorage.getItem(key)
}

function writeStorage(key: string, value: string): void {
  if (!canUseStorage()) return
  window.localStorage.setItem(key, value)
}

function removeStorage(key: string): void {
  if (!canUseStorage()) return
  window.localStorage.removeItem(key)
}

export function readBackendAccessState(): string | null {
  return readStorage(ACCESS_STATE_STORAGE_KEY)
}

function writeBackendAccessState(value: string): void {
  writeStorage(ACCESS_STATE_STORAGE_KEY, value)
}

function clearBackendAccessState(): void {
  removeStorage(ACCESS_STATE_STORAGE_KEY)
}

export function setBackendAuthTokens(tokens: BackendAuthData): void {
  writeStorage(ACCESS_TOKEN_STORAGE_KEY, tokens.accessToken)
  if (tokens.refreshToken) {
    writeStorage(REFRESH_TOKEN_STORAGE_KEY, tokens.refreshToken)
  }
  clearBackendAccessState()
  clearResponseCache("/auth/me")
}

export function clearBackendAuthTokens(options?: { keepAccessState?: boolean }): void {
  removeStorage(ACCESS_TOKEN_STORAGE_KEY)
  removeStorage(REFRESH_TOKEN_STORAGE_KEY)
  if (!options?.keepAccessState) {
    clearBackendAccessState()
  }
  clearResponseCache("/auth/me")
}

function buildUrl(path: string, query?: QueryParams): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  return `${API_BASE_URL}${normalizedPath}${buildQueryString(query)}`
}

function parseError(status: number, envelope?: Partial<ApiEnvelope<unknown>>): ApiClientError {
  const payload = envelope?.error
  return new ApiClientError(payload?.message ?? "API request failed", {
    code: payload?.code ?? "UNKNOWN_ERROR",
    status,
    requestId: payload?.requestId,
    details: payload?.details,
  })
}

function isAuthBootstrapPath(path: string): boolean {
  const normalized = path.startsWith("/") ? path : `/${path}`
  return normalized === "/auth/login" || normalized === "/auth/refresh" || normalized === "/auth/exchange"
}

function normalizePath(path: string): string {
  return path.startsWith("/") ? path : `/${path}`
}

function buildRequestKey(path: string, query: QueryParams | undefined, accessToken: string | null): string {
  return `${normalizePath(path)}${buildQueryString(query)}::${accessToken ?? "anon"}`
}

function getCacheTtlMs(path: string): number {
  const normalized = normalizePath(path)

  if (normalized === "/auth/me") return 60 * 1000
  if (normalized === "/admin/apps") return 0
  if (
    normalized.startsWith("/raydar/") ||
    normalized.startsWith("/trends/") ||
    normalized.startsWith("/content/") ||
    normalized.startsWith("/tv/") ||
    normalized.startsWith("/fasttv")
  ) {
    return 5 * 1000
  }

  return 0
}

function readResponseCache<T>(cacheKey: string): ApiEnvelope<T> | null {
  const cached = responseCache.get(cacheKey)
  if (!cached) return null

  if (cached.expiresAt <= Date.now()) {
    responseCache.delete(cacheKey)
    return null
  }

  return cached.value as ApiEnvelope<T>
}

function writeResponseCache<T>(cacheKey: string, envelope: ApiEnvelope<T>, ttlMs: number): void {
  if (ttlMs <= 0) return

  responseCache.set(cacheKey, {
    expiresAt: Date.now() + ttlMs,
    value: envelope,
  })
}

function clearResponseCache(path?: string): void {
  if (!path) {
    responseCache.clear()
    return
  }

  const normalized = normalizePath(path)
  for (const key of responseCache.keys()) {
    if (key.startsWith(`${normalized}?`) || key.startsWith(`${normalized}::`)) {
      responseCache.delete(key)
    }
  }
}

export function clearApiResponseCache(path?: string): void {
  clearResponseCache(path)
}

async function parseEnvelope<T>(response: Response): Promise<ApiEnvelope<T> | undefined> {
  try {
    return (await response.json()) as ApiEnvelope<T>
  } catch {
    return undefined
  }
}

async function exchangeBackendAccessToken(): Promise<string | null> {
  if (!canUseStorage()) return null
  if (exchangePromise) return exchangePromise

  exchangePromise = (async () => {
    try {
      const response = await fetch(BACKEND_EXCHANGE_ROUTE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      })

      const envelope = (await response.json().catch(() => undefined)) as ApiEnvelope<BackendAuthData> | undefined

      if (!response.ok || !envelope?.success || !envelope.data?.accessToken) {
        const message = envelope?.error?.message?.toLowerCase() ?? ""
        const accessState =
          message.includes("request created")
            ? "requested"
            : message.includes("rejected")
              ? "rejected"
              : message.includes("pending")
                ? "pending"
                : message.includes("approval")
                  ? "pending"
                  : null

        if (accessState) {
          writeBackendAccessState(accessState)
        }
        clearBackendAuthTokens({ keepAccessState: Boolean(accessState) })
        return null
      }

      setBackendAuthTokens(envelope.data)
      return envelope.data.accessToken
    } catch {
      return null
    }
  })()

  const token = await exchangePromise
  exchangePromise = null
  return token
}

async function refreshBackendAccessToken(): Promise<string | null> {
  if (!canUseStorage()) return null
  if (refreshPromise) return refreshPromise

  const refreshToken = readStorage(REFRESH_TOKEN_STORAGE_KEY)
  if (!refreshToken) return null

  refreshPromise = (async () => {
    try {
      const response = await fetch(buildUrl("/auth/refresh"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token: refreshToken }),
        cache: "no-store",
      })

      const envelope = (await response.json().catch(() => undefined)) as ApiEnvelope<{ accessToken: string }> | undefined

      if (!response.ok || !envelope?.success || !envelope.data?.accessToken) {
        clearBackendAuthTokens()
        return null
      }

      writeStorage(ACCESS_TOKEN_STORAGE_KEY, envelope.data.accessToken)
      return envelope.data.accessToken
    } catch {
      return null
    }
  })()

  const token = await refreshPromise
  refreshPromise = null
  return token
}

async function resolveAccessToken(path: string): Promise<string | null> {
  const currentToken = readStorage(ACCESS_TOKEN_STORAGE_KEY)
  if (currentToken) return currentToken
  if (isAuthBootstrapPath(path)) return null

  return exchangeBackendAccessToken()
}

async function executeGet<T>(
  url: string,
  signal: AbortSignal,
  accessToken: string | null,
): Promise<{ response: Response; envelope?: ApiEnvelope<T> }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }

  const response = await fetch(url, {
    method: "GET",
    signal,
    headers,
    cache: "no-store",
  })

  const envelope = await parseEnvelope<T>(response)
  return { response, envelope }
}

async function executeMutation<T>(
  method: "PATCH" | "POST" | "DELETE",
  url: string,
  signal: AbortSignal,
  accessToken: string | null,
  body?: unknown,
): Promise<{ response: Response; envelope?: ApiEnvelope<T> }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }

  const response = await fetch(url, {
    method,
    signal,
    headers,
    cache: "no-store",
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  const envelope = await parseEnvelope<T>(response)
  return { response, envelope }
}

export async function apiGet<T>(
  path: string,
  query?: QueryParams,
  options?: { timeoutMs?: number; signal?: AbortSignal },
): Promise<ApiEnvelope<T>> {
  const controller = new AbortController()
  const timeoutMs = options?.timeoutMs ?? 10000

  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
  const cleanup = () => clearTimeout(timeoutId)

  try {
    const signal = options?.signal ?? controller.signal
    const url = buildUrl(path, query)
    const requiresAuth = !isAuthBootstrapPath(path)
    const cacheTtlMs = getCacheTtlMs(path)

    let accessToken = await resolveAccessToken(path)
    let requestKey = buildRequestKey(path, query, accessToken)
    const cachedResponse = readResponseCache<T>(requestKey)
    if (cachedResponse) {
      return cachedResponse
    }

    const executeRequest = async (currentKey: string, currentAccessToken: string | null): Promise<ApiEnvelope<T>> => {
      const existingRequest = inflightGetRequests.get(currentKey)
      if (existingRequest) {
        return existingRequest as Promise<ApiEnvelope<T>>
      }

      const requestPromise = (async () => {
        let { response, envelope } = await executeGet<T>(url, signal, currentAccessToken)

        if (requiresAuth && response.status === 401) {
          clearResponseCache(path)
          accessToken = (await refreshBackendAccessToken()) ?? (await exchangeBackendAccessToken())
          requestKey = buildRequestKey(path, query, accessToken)
          if (accessToken) {
            const retried = await executeGet<T>(url, signal, accessToken)
            response = retried.response
            envelope = retried.envelope
          }
        }

        if (!response.ok || !envelope?.success) {
          throw parseError(response.status, envelope)
        }

        writeResponseCache(requestKey, envelope, cacheTtlMs)
        return envelope
      })()

      inflightGetRequests.set(currentKey, requestPromise as Promise<ApiEnvelope<unknown>>)

      try {
        return await requestPromise
      } finally {
        if (inflightGetRequests.get(currentKey) === requestPromise) {
          inflightGetRequests.delete(currentKey)
        }
      }
    }

    return await executeRequest(requestKey, accessToken)
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiClientError("API request timeout", {
        code: "REQUEST_TIMEOUT",
        status: 408,
      })
    }

    throw new ApiClientError("Network error", {
      code: "NETWORK_ERROR",
      status: 0,
      details: error,
    })
  } finally {
    cleanup()
  }
}

async function apiMutation<T>(
  method: "PATCH" | "POST" | "DELETE",
  path: string,
  body?: unknown,
  options?: { timeoutMs?: number; signal?: AbortSignal },
): Promise<ApiEnvelope<T>> {
  const controller = new AbortController()
  const timeoutMs = options?.timeoutMs ?? 10000

  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
  const cleanup = () => clearTimeout(timeoutId)

  try {
    const signal = options?.signal ?? controller.signal
    const url = buildUrl(path)
    const requiresAuth = !isAuthBootstrapPath(path)

    let accessToken = await resolveAccessToken(path)
    let { response, envelope } = await executeMutation<T>(method, url, signal, accessToken, body)

    if (requiresAuth && response.status === 401) {
      clearResponseCache(path)
      accessToken = (await refreshBackendAccessToken()) ?? (await exchangeBackendAccessToken())
      if (accessToken) {
        const retried = await executeMutation<T>(method, url, signal, accessToken, body)
        response = retried.response
        envelope = retried.envelope
      }
    }

    if (!response.ok || !envelope?.success) {
      throw parseError(response.status, envelope)
    }

    clearResponseCache()
    return envelope
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiClientError("API request timeout", {
        code: "REQUEST_TIMEOUT",
        status: 408,
      })
    }

    throw new ApiClientError("Network error", {
      code: "NETWORK_ERROR",
      status: 0,
      details: error,
    })
  } finally {
    cleanup()
  }
}

export async function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: { timeoutMs?: number; signal?: AbortSignal },
): Promise<ApiEnvelope<T>> {
  return apiMutation<T>("PATCH", path, body, options)
}

export async function apiDelete<T>(
  path: string,
  options?: { timeoutMs?: number; signal?: AbortSignal },
): Promise<ApiEnvelope<T>> {
  return apiMutation<T>("DELETE", path, undefined, options)
}
