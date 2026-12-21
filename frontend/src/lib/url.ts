import { z } from 'zod'
import { API_BASE_URL } from '@/api/client'

export const MAX_URL_LENGTH = 2048

/** Where short links live. In development the API is proxied, but links point at the backend. */
export const SHORT_LINK_BASE =
  API_BASE_URL || import.meta.env.VITE_API_PROXY_TARGET || 'http://localhost:8080'

function parse(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : undefined
  } catch {
    return undefined
  }
}

/** The value if it is safe to use as a link target. The API also accepts `javascript:` URLs. */
export function safeHref(value: string) {
  return parse(value) ? value : undefined
}

export const urlFormSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'Enter a URL to shorten.')
    .transform((value, context) => {
      const url = parse(value)
      const ownHosts = [new URL(SHORT_LINK_BASE).host, window.location.host]
      let message: string | undefined
      if (!url) message = 'Enter a full address starting with http:// or https://'
      else if (url.href.length > MAX_URL_LENGTH)
        message = `Use a URL of at most ${MAX_URL_LENGTH} characters.`
      else if (ownHosts.includes(url.host)) message = 'This address already belongs to the shortener.'

      if (!url || message) {
        context.addIssue({ code: 'custom', message })
        return z.NEVER
      }
      // Normalised, so non-ASCII characters are encoded before they reach a Location header
      return url.href
    }),
})
