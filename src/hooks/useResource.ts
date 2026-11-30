import { useEffect, useState } from 'react'
import { mensaje } from '../services/api'

export function useResource<T>(load: () => Promise<T>) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{load: typeof load; version: number; data?: T; error?: string}>()
  useEffect(() => {
    let current = true
    load().then(
      data => { if (current) setResult({load, version, data}) },
      error => { if (current) setResult({load, version, error: mensaje(error)}) },
    )
    return () => { current = false }
  }, [load, version])
  const active = result?.load === load && result.version === version ? result : undefined
  return {data: active?.data, error: active?.error, loading: !active, reload: () => setVersion(value => value + 1)}
}
