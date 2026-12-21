import { describe, expect, it, vi } from 'vitest'
import { createLink, getLink } from './links'

function respondWith(response: Response) {
  const fetch = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('API client', () => {
  it('posts the URL and returns the created link', async () => {
    const created = { shortCode: 'abc123', shortUrl: 'http://localhost:8080/abc123' }
    const fetch = respondWith(Response.json(created))

    await expect(createLink('https://example.com/')).resolves.toEqual(created)
    expect(fetch).toHaveBeenCalledWith('/api/urls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"originalUrl":"https://example.com/"}',
    })
  })

  it.each([400, 404, 500])('reports status %i', async (status) => {
    respondWith(new Response(null, { status }))

    await expect(getLink('abc123')).rejects.toMatchObject({ status })
  })

  it('reads Retry-After from a 429', async () => {
    respondWith(new Response(null, { status: 429, headers: { 'Retry-After': '42' } }))

    await expect(getLink('abc123')).rejects.toMatchObject({ status: 429, retryAfter: 42 })
  })

  it('reports an unreachable server as status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(getLink('abc123')).rejects.toMatchObject({ status: 0 })
  })

  it('rejects a successful response that is not JSON', async () => {
    respondWith(new Response('<!doctype html>'))

    await expect(getLink('abc123')).rejects.toMatchObject({ status: 502 })
  })
})
