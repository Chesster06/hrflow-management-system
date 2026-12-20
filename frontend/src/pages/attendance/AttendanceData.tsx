import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api/Api'

export function attendanceError(error: unknown) {
  return error instanceof Error ? error.message : 'Unable to reach the attendance service.'
}

export function useAttendanceData<T>(path: string) {
  const [data, setData] = useState<T>()
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => {
    setSaveError('')
    setVersion(current => current + 1)
  }, [])

  useEffect(() => {
    let active = true
    setLoadError('')
    setLoading(true)
    api<T>(path).then(result => {
      if (active) setData(result)
    }).catch(error => {
      if (active) setLoadError(attendanceError(error))
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [path, version])

  useEffect(() => {
    if (!saveError) return
    const timeout = window.setTimeout(() => setSaveError(''), 6000)
    return () => window.clearTimeout(timeout)
  }, [saveError])

  async function save(url: string, method: 'POST' | 'PATCH', body: unknown) {
    if (saving || loading) return false
    setSaving(true)
    setSaveError('')
    try {
      await api(url, method, body)
      reload()
      return true
    } catch (error) {
      setSaveError(attendanceError(error))
      return false
    } finally {
      setSaving(false)
    }
  }

  const feedback = loadError || saveError ? (
    <div className="app-toast app-toast-error" role="alert">
      <span>{loadError || saveError}</span>
    </div>
  ) : loading && !data ? <p className="attendance-empty-state" role="status">Loading…</p> : null

  return { data, feedback, reload, save, saving, busy: saving || loading || Boolean(loadError), clearError: () => setSaveError('') }
}
