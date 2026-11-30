import type { ReactNode } from 'react'

export function Feedback({loading, error, retry, children}: {loading?: boolean; error?: string; retry?: () => void; children: ReactNode}) {
  if (loading) return <p role="status">Cargando…</p>
  if (error) return <div className="notice"><p role="alert">{error}</p>{retry && <button onClick={retry}>Reintentar</button>}</div>
  return children
}
