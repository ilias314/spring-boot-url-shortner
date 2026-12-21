import { useQuery } from '@tanstack/react-query'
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
    <button type="button" className="button" disabled={secondsLeft > 0} onClick={() => query.refetch()}>
      {secondsLeft > 0 ? `Try again in ${secondsLeft} s` : 'Try again'}
    </button>
  )

  return (
    <div className="space-y-6">
      <title>{`Stats for ${shortCode}`}</title>
      <Link to="/" className="text-sm text-blue-700 hover:underline">
        ← Back
      </Link>
      <h1 className="text-2xl font-bold">Link stats</h1>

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
          <div className="rounded border border-gray-200 p-4">
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-gray-600">Total clicks</dt>
                  <dd data-testid="click-count" className="text-3xl font-bold">
                    {link.clickCount.toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-600">Created</dt>
                  <dd className="mt-1">{formatDate(link.createdAt)}</dd>
                </div>
                {link.expiresAt && (
                  <div>
                    <dt className="text-gray-600">
                      {parseApiDate(link.expiresAt).getTime() < query.dataUpdatedAt ? 'Expired' : 'Expires'}
                    </dt>
                    <dd className="mt-1">{formatDate(link.expiresAt)}</dd>
                  </div>
                )}
                <div className="sm:col-span-2">
                  <dt className="text-gray-600">Short link</dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-2">
                    <ExternalLink url={shortUrl} className="break-all text-blue-700 hover:underline" />
                    <CopyButton value={shortUrl} compact />
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-gray-600">Destination</dt>
                  <dd className="mt-1">
                    <ExternalLink url={link.originalUrl} className="break-all hover:underline" />
                  </dd>
                </div>
              </dl>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-gray-600 max-w-md text-xs">
              Every visit counts, including bots, link previews and your own. Anyone who has the code
              can see these stats.
            </p>
            <button
              type="button"
              className="button"
              disabled={query.isFetching || secondsLeft > 0}
              onClick={() => query.refetch()}
            >
              Refresh
            </button>
          </div>
        </>
      )}
    </div>
  )
}
