import type { ComponentProps } from 'react'
import { safeHref } from '@/lib/url'

type Props = Omit<ComponentProps<'a'>, 'href'> & { url: string }

/**
 * A link to a URL we didn't make. Anything but http and https is shown as plain text.
 * Passes other props through, so it can be styled as a button.
 */
export function ExternalLink({ url, children = url, ...props }: Props) {
  const href = safeHref(url)
  if (!href) return <span className={props.className}>{url}</span>
  return (
    <a {...props} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}
