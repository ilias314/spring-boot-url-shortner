export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

/** A failed call. The backend sends few error bodies, so the status says what happened. */
export class ApiError extends Error {
  /** HTTP status, or 0 when the server could not be reached */
  readonly status: number
  /** Seconds to wait, set on 429 */
  readonly retryAfter: number | undefined

  constructor(status: number, retryAfter?: number) {
    super(`Request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.retryAfter = retryAfter
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(API_BASE_URL + path, init)
  } catch {
    throw new ApiError(0)
  }

  if (!response.ok) {
    const retryAfter =
      response.status === 429 ? Number(response.headers.get('Retry-After')) || 60 : undefined
    throw new ApiError(response.status, retryAfter)
  }

  try {
    return (await response.json()) as T
  } catch {
    // A 200 that isn't JSON comes from something other than the API
    throw new ApiError(502)
  }
}
