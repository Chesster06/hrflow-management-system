import { useEffect, useState } from 'react'
import { api, errorMessage } from './Api'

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
    }).catch(reason => {
      if (active) setError(errorMessage(reason, 'Unable to load this resource.'))
    })
    return () => { active = false }
  }, [path, revision])

  return { data, error, reload }
}
