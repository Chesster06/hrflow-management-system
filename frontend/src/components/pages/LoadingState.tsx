import { LoaderCircle } from 'lucide-react'

export function LoadingState() {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <LoaderCircle size={17} aria-hidden="true" />
      <span>Loading directory</span>
    </div>
  )
}
