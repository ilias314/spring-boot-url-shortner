import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, Route, Routes } from 'react-router'
import { HomePage } from '@/pages/HomePage'
import { LinkPage } from '@/pages/LinkPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

function createQueryClient() {
  // No automatic retries: they would eat into the rate limit, and each error offers its own.
  // networkMode 'always' reports being offline as an error instead of pausing silently.
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, networkMode: 'always' },
      mutations: { networkMode: 'always' },
    },
  })
}

export function App() {
  const [queryClient] = useState(createQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      <header className="border-b border-gray-200">
        <div className="mx-auto max-w-xl px-4 py-3">
          <Link to="/" className="font-bold">
            URL Shortener
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-xl px-4 py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/links/:shortCode" element={<LinkPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="mx-auto max-w-xl px-4 pb-6 text-xs text-gray-500">
        A student project built with Spring Boot and React.
      </footer>
    </QueryClientProvider>
  )
}
