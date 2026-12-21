import { useEffect, useState } from 'react'

/** Seconds left until `seconds` have passed since `startedAt`; 0 when nothing is running. */
export function useCountdown(seconds: number | undefined, startedAt: number) {
  const deadline = seconds ? startedAt + seconds * 1000 : 0
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (deadline <= Date.now()) return
    const timer = setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= deadline) clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [deadline])

  // `now` can be older than a new deadline for one tick, so cap at the full wait
  return Math.min(seconds ?? 0, Math.max(0, Math.ceil((deadline - now) / 1000)))
}
