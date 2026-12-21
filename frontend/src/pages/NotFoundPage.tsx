import { Link } from 'react-router'
import { StatePanel } from '@/components/StatePanel'

export function NotFoundPage() {
  return (
    <>
      <title>Page not found</title>
      <h1 className="sr-only">Page not found</h1>
      <StatePanel
        title="Page not found"
        action={
          <Link to="/" className="button">
            Back to your links
          </Link>
        }
      >
        There is nothing at this address.
      </StatePanel>
    </>
  )
}
