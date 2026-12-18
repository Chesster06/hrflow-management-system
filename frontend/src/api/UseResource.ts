import { useEffect, useState } from 'react'
import { api } from './Api'

export function useResource<T>(path: string) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  function reload() {
    setRevision(current => current + 1)
  }

  useEffect(() => {
    let active = true
    setData(undefined)
    setError('')
    api<T>(path).then(value => {
      if (active) setData(value)
    }).catch(error => {
      if (active) setError(error.message)
    })
    return () => { active = false }
  }, [path, revision])

  return { data, error, reload }
}
