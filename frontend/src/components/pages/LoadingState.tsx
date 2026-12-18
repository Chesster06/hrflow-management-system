import { LoaderCircle } from 'lucide-react'

type LoadingStateProps = {
  label?: string
}

export function LoadingState({ label = 'Loading…' }: LoadingStateProps) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <LoaderCircle size={17} aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}
