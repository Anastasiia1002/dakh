type CacheEntry = {
  expiresAt: number
  value: unknown
}

const inflight = new Map<string, Promise<unknown>>()
const cache = new Map<string, CacheEntry>()

export const PUBLIC_GET_CACHE_TTL_MS = 20_000

function abortError() {
  const error = new Error('Aborted')
  error.name = 'AbortError'
  return error
}

function waitForSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise
  if (signal.aborted) return Promise.reject(abortError())
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      signal.removeEventListener('abort', onAbort)
      reject(abortError())
    }
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort)
        if (signal.aborted) reject(abortError())
        else resolve(value)
      },
      (error: unknown) => {
        signal.removeEventListener('abort', onAbort)
        reject(error)
      },
    )
  })
}

/** Deduplicate identical public GETs and reuse a short-lived successful response. */
export function cachedPublicGet<T>(
  key: string,
  loader: () => Promise<T>,
  signal?: AbortSignal,
  ttlMs = PUBLIC_GET_CACHE_TTL_MS,
): Promise<T> {
  const cached = cache.get(key)
  if (cached && cached.expiresAt > Date.now()) {
    return waitForSignal(Promise.resolve(cached.value as T), signal)
  }
  const pending = inflight.get(key)
  const shared =
    pending ??
    loader()
      .then((value) => {
        cache.set(key, { value, expiresAt: Date.now() + ttlMs })
        return value
      })
      .finally(() => {
        inflight.delete(key)
      })
  if (!pending) inflight.set(key, shared)
  return waitForSignal(shared as Promise<T>, signal)
}

export function clearPublicGetCache() {
  inflight.clear()
  cache.clear()
}
