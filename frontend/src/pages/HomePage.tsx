import { useState } from 'react'
import { RecentLinks } from '@/components/RecentLinks'
import { ResultCard } from '@/components/ResultCard'
import { UrlForm } from '@/components/UrlForm'
import { useHistory, type HistoryEntry } from '@/lib/history'

export function HomePage() {
  const [created, setCreated] = useState<HistoryEntry>()
  const history = useHistory()
  // Hide the card once its link is removed from the list
  const removed = created && !history.some((link) => link.shortCode === created.shortCode)

  return (
    <div className="space-y-8">
      <title>URL Shortener</title>
      <div>
        <h1 className="text-2xl font-bold">Shorten a link</h1>
        <p className="mt-1 text-gray-600">Paste a long address and get a short one.</p>
      </div>
      <UrlForm onCreated={setCreated} />
      {created && !removed && <ResultCard link={created} />}
      <RecentLinks />
    </div>
  )
}
