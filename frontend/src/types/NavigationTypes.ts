import type { LucideIcon } from 'lucide-react'
import type { PageKey } from './PageTypes'

export type NavigationItem = {
  label: string
  icon: LucideIcon
  pageKey?: PageKey
  expandable?: boolean
  children?: NavigationItem[]
}
