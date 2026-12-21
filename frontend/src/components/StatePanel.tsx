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
      className={`rounded border p-4 text-center ${alert ? 'border-red-300' : 'border-gray-200'}`}
    >
      <p className="font-medium">{title}</p>
      {children && <p className="mt-1 text-sm text-gray-600">{children}</p>}
      {action && <div className="mt-3 flex justify-center">{action}</div>}
    </div>
  )
}
