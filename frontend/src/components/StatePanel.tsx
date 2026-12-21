import type { ReactNode } from 'react'

export function StatePanel({
  title,
  children,
  action,
  alert = false,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
  alert?: boolean
}) {
  return (
    <div
      role={alert ? 'alert' : undefined}
      className={`border-l-4 py-1 pl-4 ${alert ? 'border-red-700' : 'border-neutral-300'}`}
    >
      <p className="font-semibold">{title}</p>
      {children && <p className="mt-1 text-sm text-neutral-600">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
