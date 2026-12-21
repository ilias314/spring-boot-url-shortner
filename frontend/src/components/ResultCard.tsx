import { Link } from 'react-router'
import { CopyButton } from '@/components/CopyButton'
import { ExternalLink } from '@/components/ExternalLink'
import type { HistoryEntry } from '@/lib/history'

export function ResultCard({ link }: { link: HistoryEntry }) {
  return (
    <div className="space-y-3 rounded border border-blue-300 bg-blue-50 p-4">
        <h2 className="text-sm font-medium" role="status">
          Your short link is ready
        </h2>
        <p data-testid="short-url" className="text-lg text-blue-700 font-medium break-all select-all">
          {link.shortUrl}
        </p>
        <p className="truncate text-sm text-gray-600" title={link.originalUrl}>
          {link.originalUrl}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <CopyButton key={link.shortCode} value={link.shortUrl} />
          <ExternalLink url={link.shortUrl} className="button">
            Open
          </ExternalLink>
          <Link to={`/links/${link.shortCode}`} className="button">
            View stats
          </Link>
        </div>
    </div>
  )
}
