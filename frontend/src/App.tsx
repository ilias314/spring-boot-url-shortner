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
      <div className="mx-auto max-w-2xl px-5">
        <header className="flex items-baseline justify-between border-b-2 border-neutral-900 py-4">
          <Link to="/" className="font-mono font-bold">
            url-shortener
          </Link>
          <a href="https://github.com/ilias314/spring-boot-url-shortner" className="action">
            Source code
          </a>
        </header>
        <main className="py-10">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/links/:shortCode" element={<LinkPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <footer className="border-t border-neutral-200 py-4 text-xs text-neutral-500">
          Student project. React frontend, Spring Boot API, PostgreSQL and Redis.
        </footer>
      </div>
    </QueryClientProvider>
  )
}
