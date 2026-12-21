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
        <h2 id="recent-heading" className="font-bold">
          My links
        </h2>
        <p className="text-xs text-neutral-500">Saved in this browser only</p>
      </div>

      {links.length === 0 ? (
        <StatePanel title="No links yet">Links you create appear here.</StatePanel>
      ) : (
        <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
          {links.map((link) => (
            <li key={link.shortCode} className="py-3">
              <ExternalLink
                url={link.shortUrl}
                className="block truncate font-mono font-bold text-emerald-800 hover:underline"
              />
              <ExternalLink
                url={link.originalUrl}
                className="block truncate text-sm text-neutral-600 hover:underline"
              />
              <div className="mt-1 flex flex-wrap items-center gap-x-4">
                <span className="mr-auto text-xs text-neutral-500">
                  {formatDate(link.createdAt)}
                </span>
                <CopyButton value={link.shortUrl} compact />
                <Link
                  to={`/links/${link.shortCode}`}
                  className="action"
                  aria-label={`Stats for ${link.shortCode}`}
                >
                  Stats
                </Link>
                <button
                  type="button"
                  className="action"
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
