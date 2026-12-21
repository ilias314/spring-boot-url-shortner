import { useEffect, useState } from 'react'

export function CopyButton({ value, compact = false }: { value: string; compact?: boolean }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (status === 'idle') return
    const timer = setTimeout(() => setStatus('idle'), 3000)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <>
      <button
        type="button"
        className="button"
        aria-label={compact ? `Copy ${value}` : undefined}
        onClick={copy}
      >
        {status === 'copied' ? 'Copied' : 'Copy'}
      </button>
      <span role="status" className={status === 'failed' ? 'text-xs text-red-700' : 'sr-only'}>
        {status === 'copied' && 'Copied to clipboard'}
        {status === 'failed' && 'Could not copy. Select the link and copy it.'}
      </span>
    </>
  )
}
