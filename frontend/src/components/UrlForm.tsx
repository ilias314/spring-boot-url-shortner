import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { ApiError } from '@/api/client'
import { createLink } from '@/api/links'
import { addToHistory, type HistoryEntry } from '@/lib/history'
import { urlFormSchema } from '@/lib/url'
import { useCountdown } from '@/lib/useCountdown'

const SLOW_AFTER_MS = 5000

export function UrlForm({ onCreated }: { onCreated: (link: HistoryEntry) => void }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(urlFormSchema), defaultValues: { url: '' } })

  const mutation = useMutation({
    mutationFn: createLink,
    onSuccess: (created, originalUrl) => {
      // The response has no creation time, so record the browser's
      const entry = { ...created, originalUrl, createdAt: new Date().toISOString() }
      addToHistory(entry)
      onCreated(entry)
      reset()
    },
  })

  const error = mutation.error instanceof ApiError ? mutation.error : undefined
  const secondsLeft = useCountdown(error?.retryAfter, mutation.submittedAt)
  const slow = useIsSlow(mutation.isPending)
  // A rate limit message goes away once the wait is over
  const failed = mutation.isError && !(error?.status === 429 && secondsLeft === 0)

  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ url }) => {
        if (secondsLeft === 0) mutation.mutate(url)
      })}
    >
      <label htmlFor="url" className="text-sm font-semibold">
        Long URL
      </label>
      <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
        <input
          id="url"
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://example.com/a/very/long/address"
          className="w-full min-w-0 border-2 border-neutral-900 px-3 py-2 aria-invalid:border-red-600"
          aria-invalid={errors.url ? true : undefined}
          aria-describedby={errors.url ? 'url-error' : undefined}
          {...register('url')}
        />
        <button type="submit" className="button-primary" disabled={mutation.isPending || secondsLeft > 0}>
          {mutation.isPending ? 'Shortening…' : 'Shorten'}
        </button>
      </div>

      {errors.url && (
        <p id="url-error" role="alert" className="mt-2 text-red-700 text-sm">
          {errors.url.message}
        </p>
      )}
      {slow && (
        <p role="status" className="mt-2 text-neutral-600 text-sm">
          Still working. The server may be waking up, which can take a minute.
        </p>
      )}
      {failed && (
        <p role="alert" className="mt-2 text-red-700 text-sm">
          {errorMessage(error?.status)}
          {secondsLeft > 0 && (
            // The count changes every second, too often to announce each time
            <span aria-live="off"> Try again in {secondsLeft} s.</span>
          )}
        </p>
      )}
    </form>
  )
}

function errorMessage(status: number | undefined) {
  if (status === 429) return 'Too many links created from your network.'
  if (status === 400) return 'The server rejected this URL.'
  if (status === 0) return 'Could not reach the server. Check your connection and try again.'
  return 'The server could not create the link. Try again in a moment.'
}

function useIsSlow(pending: boolean) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!pending) return
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [pending])
  return slow
}
