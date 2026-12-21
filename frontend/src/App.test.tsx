import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { addToHistory } from './lib/history'

const created = { shortCode: 'abc123', shortUrl: 'http://localhost:8080/abc123' }
const details = {
  shortCode: 'abc123',
  originalUrl: 'https://example.com/page',
  createdAt: '2026-01-02T03:04:05',
  expiresAt: null,
  clickCount: 7,
}

function setup(path: string, ...responses: Response[]) {
  const fetch = vi.fn()
  responses.forEach((response) => fetch.mockResolvedValueOnce(response))
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  return { fetch, user }
}

async function shorten(user: ReturnType<typeof userEvent.setup>, url: string) {
  await user.type(screen.getByLabelText('Long URL'), url)
  await user.keyboard('{Enter}')
}

describe('home page', () => {
  it('creates a link, lists it and copies it', async () => {
    const { user } = setup('/', Response.json(created))
    expect(screen.getByText('No links yet')).toBeInTheDocument()

    await shorten(user, 'https://example.com/page')

    expect(await screen.findByTestId('short-url')).toHaveTextContent(created.shortUrl)
    const list = screen.getByRole('list')
    expect(within(list).getByRole('link', { name: 'https://example.com/page' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(await navigator.clipboard.readText()).toBe(created.shortUrl)
    expect(screen.getByText('Copied to clipboard')).toBeInTheDocument()
  })

  it('does not send an invalid URL', async () => {
    const { fetch, user } = setup('/')

    await shorten(user, 'example.com')

    expect(await screen.findByRole('alert')).toHaveTextContent('starting with http')
    expect(screen.getByLabelText('Long URL')).toHaveAccessibleDescription(/starting with http/)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('blocks submitting while rate limited', async () => {
    const limited = new Response(null, { status: 429, headers: { 'Retry-After': '30' } })
    const { fetch, user } = setup('/', limited)

    await shorten(user, 'https://example.com')

    expect(await screen.findByRole('alert')).toHaveTextContent(/Try again in (30|29) s/)
    expect(screen.getByRole('button', { name: 'Shorten' })).toBeDisabled()
    await user.type(screen.getByLabelText('Long URL'), '{Enter}')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('keeps the input after a server error', async () => {
    const { user } = setup('/', new Response(null, { status: 500 }))

    await shorten(user, 'https://example.com')

    expect(await screen.findByRole('alert')).toHaveTextContent('could not create the link')
    expect(screen.getByLabelText('Long URL')).toHaveValue('https://example.com')
  })

  it('never links to a stored javascript: URL', () => {
    addToHistory({
      ...created,
      originalUrl: 'javascript:alert(1)',
      createdAt: '2026-01-02T03:04:05Z',
    })
    setup('/')

    expect(screen.getByText('javascript:alert(1)').closest('a')).toBeNull()
  })
})

describe('stats page', () => {
  it('shows the click count and refreshes it', async () => {
    const { user } = setup(
      '/links/abc123',
      Response.json(details),
      Response.json({ ...details, clickCount: 8 }),
    )

    expect(await screen.findByTestId('click-count')).toHaveTextContent('7')
    await user.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(await screen.findByText('8')).toBeInTheDocument()
  })

  it('says when a link does not exist', async () => {
    setup('/links/nope12', new Response(null, { status: 404 }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Link not found')
  })

  it('offers a retry after a server error', async () => {
    const failure = new Response(null, { status: 500 })
    const { user } = setup('/links/abc123', failure, Response.json(details))

    await user.click(await screen.findByRole('button', { name: 'Try again' }))

    expect(await screen.findByTestId('click-count')).toHaveTextContent('7')
  })
})
