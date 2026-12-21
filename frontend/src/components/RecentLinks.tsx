import { Link } from 'react-router'
import { CopyButton } from '@/components/CopyButton'
import { ExternalLink } from '@/components/ExternalLink'
import { StatePanel } from '@/components/StatePanel'
import { formatDate } from '@/lib/date'
import { removeFromHistory, useHistory } from '@/lib/history'

export function RecentLinks() {
  const links = useHistory()

  return (
    <section aria-labelledby="recent-heading" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="recent-heading" className="text-lg font-semibold">
          My links
        </h2>
        <p className="text-gray-500 text-xs">Saved in this browser only</p>
      </div>

      {links.length === 0 ? (
        <StatePanel title="No links yet">Links you create will appear here.</StatePanel>
      ) : (
        <ul className="divide-y divide-gray-200 rounded border border-gray-200">
          {links.map((link) => (
            <li key={link.shortCode} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <ExternalLink
                  url={link.shortUrl}
                  className="block text-blue-700 truncate font-medium hover:underline"
                />
                <ExternalLink
                  url={link.originalUrl}
                  className="block truncate text-sm text-gray-600 hover:underline"
                />
                <p className="text-gray-500 text-xs">{formatDate(link.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2">
                <CopyButton value={link.shortUrl} compact />
                <Link
                  to={`/links/${link.shortCode}`}
                  className="button"
                  aria-label={`Stats for ${link.shortCode}`}
                >
                  Stats
                </Link>
                <button
                  type="button"
                  className="button"
                  aria-label={`Remove ${link.shortCode} from this browser`}
                  title="Remove from this browser. The link keeps working."
                  onClick={() => removeFromHistory(link.shortCode)}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
