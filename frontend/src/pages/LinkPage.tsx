import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '@/api/client'
import { getLink } from '@/api/links'
import { CopyButton } from '@/components/CopyButton'
import { ExternalLink } from '@/components/ExternalLink'
import { StatePanel } from '@/components/StatePanel'
import { formatDate, parseApiDate } from '@/lib/date'
import { useHistory } from '@/lib/history'
import { SHORT_LINK_BASE } from '@/lib/url'
import { useCountdown } from '@/lib/useCountdown'

export function LinkPage() {
  const { shortCode = '' } = useParams()
  const query = useQuery({ queryKey: ['link', shortCode], queryFn: () => getLink(shortCode) })
  const history = useHistory()
  const shortUrl =
    history.find((link) => link.shortCode === shortCode)?.shortUrl ??
    `${SHORT_LINK_BASE}/${encodeURIComponent(shortCode)}`

  const error = query.error instanceof ApiError ? query.error : undefined
  const secondsLeft = useCountdown(error?.retryAfter, query.errorUpdatedAt)
  const notFound = error?.status === 404 || error?.status === 400
  const link = notFound ? undefined : query.data

  const retry = (
    <button type="button" className="action" disabled={secondsLeft > 0} onClick={() => query.refetch()}>
      {secondsLeft > 0 ? `Try again in ${secondsLeft} s` : 'Try again'}
    </button>
  )

  return (
    <div className="space-y-6">
      <title>{`Stats for ${shortCode}`}</title>
      <Link to="/" className="action">
        Back to all links
      </Link>
      <h1 className="font-mono text-2xl font-bold break-all">/{shortCode}</h1>

      {query.isPending && <p role="status">Loading stats…</p>}

      {notFound && (
        <StatePanel alert title="Link not found">
          There is no short link with the code “{shortCode}”.
        </StatePanel>
      )}

      {query.error && !notFound && (
        <StatePanel
          alert
          title={error?.status === 429 ? 'Too many requests' : 'Could not load the stats'}
          action={retry}
        >
          {error?.status === 429
            ? 'Wait a moment before refreshing again.'
            : 'The server may be unavailable or still waking up.'}
          {link && ' The figures below are from the last successful load.'}
        </StatePanel>
      )}

      {link && (
        <>
          <p>
            <span data-testid="click-count" className="text-6xl font-bold tabular-nums">
              {link.clickCount.toLocaleString()}
            </span>{' '}
            <span className="text-neutral-600">{link.clickCount === 1 ? 'click' : 'clicks'}</span>
          </p>
          <dl className="divide-y divide-neutral-200 border-y border-neutral-200">
            <Row term="Short link">
              <ExternalLink url={shortUrl} className="mr-4 break-all text-emerald-800 underline" />
              <CopyButton value={shortUrl} compact />
            </Row>
            <Row term="Goes to">
              <ExternalLink url={link.originalUrl} className="break-all hover:underline" />
            </Row>
            <Row term="Created">{formatDate(link.createdAt)}</Row>
            {link.expiresAt && (
              <Row
                term={
                  parseApiDate(link.expiresAt).getTime() < query.dataUpdatedAt
                    ? 'Expired'
                    : 'Expires'
                }
              >
                {formatDate(link.expiresAt)}
              </Row>
            )}
          </dl>
          <button
            type="button"
            className="action"
            disabled={query.isFetching || secondsLeft > 0}
            onClick={() => query.refetch()}
          >
            Refresh
          </button>
          <p className="text-xs text-neutral-500">
            Bots, link previews and your own visits count as clicks. Anyone with the code can see
            this page.
          </p>
        </>
      )}
    </div>
  )
}

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="gap-4 py-3 sm:flex">
      <dt className="w-28 shrink-0 text-sm text-neutral-500">{term}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  )
}
