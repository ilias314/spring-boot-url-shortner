import { request } from './client'
import type { CreatedLink, LinkDetails } from './types'

export function createLink(originalUrl: string) {
  return request<CreatedLink>('/api/urls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ originalUrl }),
  })
}

export function getLink(shortCode: string) {
  return request<LinkDetails>(`/api/urls/${encodeURIComponent(shortCode)}`)
}
