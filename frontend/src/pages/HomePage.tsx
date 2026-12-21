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
      <title>URL shortener</title>
      <h1 className="text-3xl font-bold">Make a long URL short.</h1>
      <UrlForm onCreated={setCreated} />
      {created && !removed && <ResultCard link={created} />}
      <RecentLinks />
    </div>
  )
}
