import { describe, expect, it } from 'vitest'
import { parseApiDate } from './date'
import { addToHistory, MAX_ENTRIES, readHistory, removeFromHistory } from './history'
import { safeHref, urlFormSchema } from './url'

const entry = (shortCode: string) => ({
  shortCode,
  shortUrl: `http://localhost:8080/${shortCode}`,
  originalUrl: 'https://example.com/',
  createdAt: '2026-01-02T03:04:05.000Z',
})

describe('URL rules', () => {
  const parse = (url: string) => urlFormSchema.safeParse({ url })

  it('trims and normalises a valid URL', () => {
    expect(parse('  https://Example.com/a b/é ').data?.url).toBe(
      'https://example.com/a%20b/%C3%A9',
    )
  })

  it.each([
    '',
    'example.com',
    'javascript:alert(1)',
    'ftp://example.com',
    'http://localhost:8080/abc123',
    `https://example.com/${'a'.repeat(2048)}`,
  ])('rejects %s', (url) => {
    expect(parse(url).success).toBe(false)
  })

  it('only treats http and https as linkable', () => {
    expect(safeHref('https://example.com')).toBe('https://example.com')
    expect(safeHref('javascript:alert(1)')).toBeUndefined()
    expect(safeHref('abc')).toBeUndefined()
  })
})

describe('history', () => {
  it('keeps the newest links first, up to the limit', () => {
    for (let i = 0; i <= MAX_ENTRIES; i++) addToHistory(entry(`code${i}`))

    expect(readHistory()).toHaveLength(MAX_ENTRIES)
    expect(readHistory()[0].shortCode).toBe(`code${MAX_ENTRIES}`)
  })

  it('removes a link', () => {
    addToHistory(entry('one111'))
    addToHistory(entry('two222'))
    removeFromHistory('one111')

    expect(readHistory().map((link) => link.shortCode)).toEqual(['two222'])
  })

  it.each(['not json', '{"a":1}'])('ignores stored %s', (raw) => {
    localStorage.setItem('short-links', raw)

    expect(readHistory()).toEqual([])
  })

  it('skips damaged entries', () => {
    localStorage.setItem('short-links', JSON.stringify([null, { shortCode: 1 }, entry('good11')]))

    expect(readHistory().map((link) => link.shortCode)).toEqual(['good11'])
  })
})

describe('API dates', () => {
  it('reads a time without a zone as UTC', () => {
    expect(parseApiDate('2026-01-02T03:04:05.123456').toISOString()).toBe(
      '2026-01-02T03:04:05.123Z',
    )
    expect(parseApiDate('2026-01-02T03:04:05Z').toISOString()).toBe('2026-01-02T03:04:05.000Z')
  })
})
