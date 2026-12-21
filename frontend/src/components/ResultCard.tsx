import { Link } from 'react-router'
import { CopyButton } from '@/components/CopyButton'
import { ExternalLink } from '@/components/ExternalLink'
import type { HistoryEntry } from '@/lib/history'

export function ResultCard({ link }: { link: HistoryEntry }) {
  return (
    <div className="border-l-4 border-emerald-800 bg-emerald-50 py-3 pr-3 pl-4">
      <h2 className="text-sm" role="status">
        Your short link is ready
      </h2>
      <p data-testid="short-url" className="my-1 font-mono text-lg font-bold break-all select-all">
        {link.shortUrl}
      </p>
      <div className="flex flex-wrap items-center gap-x-4">
        <CopyButton key={link.shortCode} value={link.shortUrl} />
        <ExternalLink url={link.shortUrl} className="action">
          Open
        </ExternalLink>
        <Link to={`/links/${link.shortCode}`} className="action">
          View stats
        </Link>
      </div>
    </div>
  )
}
