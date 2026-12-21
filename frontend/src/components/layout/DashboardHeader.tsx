import {
  Bell,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { api } from '../../api/Api'
import { pageDefinitions } from '../../config/PageDefinitions'
import type { Employee } from '../../types/EmployeeTypes'
import type { PageKey } from '../../types/PageTypes'

type DashboardHeaderProps = {
  collapsed: boolean
  pageTitle: string
  employee: Employee
  allowedPages: PageKey[]
  onMenuClick: () => void
  onToggleCollapse: () => void
  onNavigate: (page: PageKey) => void
  onSignOut: () => void
}

type HeaderNotification = {
  id: string
  page: PageKey
  message: string
  createdAt: string
}

const notificationTime = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'Asia/Kuala_Lumpur',
  dateStyle: 'medium',
  timeStyle: 'short',
})

function PageSearch({ allowedPages, onNavigate }: Pick<DashboardHeaderProps, 'allowedPages' | 'onNavigate'>) {
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [highlighted, setHighlighted] = useState(0)
  const search = query.trim().toLowerCase()
  const matches = search ? allowedPages.filter((page) => pageDefinitions[page].title.toLowerCase().includes(search)) : []
  const selected = matches[highlighted]

  useEffect(() => {
    function focusSearch(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && input.current?.offsetWidth) {
        event.preventDefault()
        input.current.focus()
        input.current.select()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  function selectPage(page: PageKey) {
    setQuery('')
    input.current?.blur()
    onNavigate(page)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setQuery('')
      input.current?.blur()
    } else if (event.key === 'Enter' && selected) {
      event.preventDefault()
      selectPage(selected)
    } else if (matches.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      const next = (highlighted + direction + matches.length) % matches.length
      setHighlighted(next)
      document.getElementById('page-option-' + matches[next])?.scrollIntoView({ block: 'nearest' })
    }
  }

  return (
    <div className="header-search relative">
      <Search size={17} />
      <input
        ref={input}
        placeholder="Search"
        aria-label="Search pages"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={Boolean(search)}
        aria-controls="page-results"
        aria-activedescendant={selected ? 'page-option-' + selected : undefined}
        value={query}
        onChange={(event) => { setQuery(event.target.value); setHighlighted(0) }}
        onKeyDown={handleKeyDown}
        onBlur={() => setQuery('')}
      />
      <span className="search-shortcut">{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</span>
      {search && (
        <div className="account-menu-panel w-56 max-h-72 overflow-y-auto" id="page-results" role="listbox" aria-label="Matching pages">
          {matches.map((page) => (
            <button key={page} id={'page-option-' + page} type="button" role="option" tabIndex={-1}
              aria-selected={page === selected} className="account-menu-item aria-selected:bg-blue-50"
              onMouseDown={(event) => event.preventDefault()} onClick={() => selectPage(page)}>
              {pageDefinitions[page].title}
            </button>
          ))}
          {!matches.length && <div className="p-2 text-xs text-slate-500" role="status">No matching pages</div>}
        </div>
      )}
    </div>
  )
}

export function DashboardHeader({
  collapsed, pageTitle, employee, allowedPages, onMenuClick, onToggleCollapse, onNavigate, onSignOut,
}: DashboardHeaderProps) {
  const SidebarToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const names = employee.name.trim().split(/\s+/)
  const initials = (names[0].charAt(0) + (names.length > 1 ? names[names.length - 1].charAt(0) : '')).toUpperCase()
  const [panel, setPanel] = useState<'account' | 'notifications' | null>(null)
  const [notifications, setNotifications] = useState<HeaderNotification[] | null>(null)
  const [notificationError, setNotificationError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const notificationPanel = useRef<HTMLElement>(null)
  const notificationButton = useRef<HTMLButtonElement>(null)
  const accountMenu = useRef<HTMLDivElement>(null)
  const notificationsOpen = panel === 'notifications'
  const visibleNotifications = notifications?.filter(({ page }) => allowedPages.includes(page))

  useEffect(() => {
    let isNotificationRequestActive = true
    setNotifications(null)
    setNotificationError('')
    api<HeaderNotification[]>('/notifications').then(
      (notifications) => { if (isNotificationRequestActive) setNotifications(notifications) },
      (error) => { if (isNotificationRequestActive) setNotificationError(error instanceof Error ? error.message : 'Unable to load notifications.') },
    )
    return () => { isNotificationRequestActive = false }
  }, [employee.id, refresh])

  useEffect(() => {
    if (!panel) return
    function dismissOutside(event: PointerEvent) {
      const target = event.target as Node
      if (panel === 'account' && accountMenu.current?.contains(target)) return
      if (panel === 'notifications' && (notificationPanel.current?.contains(target) || notificationButton.current?.contains(target))) return
      setPanel(null)
    }
    function dismissOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') setPanel(null)
    }
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [panel])

  function navigate(page: PageKey) {
    setPanel(null)
    if (allowedPages.includes(page)) onNavigate(page)
  }

  function toggleNotifications() {
    setPanel(notificationsOpen ? null : 'notifications')
    if (!notificationsOpen) setRefresh((refreshCount) => refreshCount + 1)
  }

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="header-icon-button mobile-only" type="button" onClick={onMenuClick} aria-label="Open menu">
            <Menu size={21} />
          </button>
          <button className="header-icon-button desktop-only" type="button" onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Minimize sidebar'} aria-expanded={!collapsed}>
            <SidebarToggleIcon size={20} />
          </button>
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{pageTitle}</strong>
          </div>
        </div>

        <div className="header-actions">
          <PageSearch allowedPages={allowedPages} onNavigate={navigate} />
          <span className="header-divider" />
          {allowedPages.includes('help-and-support') && (
            <button className="header-icon-button" type="button" aria-label="Help center" onClick={() => navigate('help-and-support')}>
              <CircleHelp size={20} />
            </button>
          )}
          <button ref={notificationButton} className="header-icon-button notification-button" type="button" aria-label="Notifications"
            aria-expanded={notificationsOpen} onClick={toggleNotifications}>
            <Bell size={20} />
            {Boolean(visibleNotifications?.length) && <span className="notification-dot" />}
          </button>
          <div className="account-menu" ref={accountMenu}>
            <button className="header-user" type="button" aria-label="Open account menu" title={employee.name}
              aria-haspopup="menu" aria-expanded={panel === 'account'} onClick={() => setPanel(panel === 'account' ? null : 'account')}>
              <span className="header-avatar">{initials}</span>
              <span className="header-user-name max-w-40 truncate">{employee.name}</span>
              <ChevronDown size={15} />
            </button>
            {panel === 'account' && (
              <div className="account-menu-panel" role="menu" aria-label="Account menu">
                <button className="account-menu-item" type="button" role="menuitem" aria-label="Sign out" onClick={onSignOut}>
                  <LogOut size={16} />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <aside ref={notificationPanel} className={`notification-panel${notificationsOpen ? ' notification-panel-open' : ''}`}
        aria-label="Notifications panel" aria-hidden={!notificationsOpen}>
        <div className="notification-panel-header">
          <h2>Notifications</h2>
          <button className="modal-close" type="button" aria-label="Close notifications" onClick={() => setPanel(null)}><X size={18} /></button>
        </div>
        {notificationsOpen && (
          <div className="notification-list">
            {notificationError ? (
              <div className="notification-empty">
                <p role="alert">{notificationError}</p>
                <button type="button" className="notification-clear-button" onClick={() => setRefresh((refreshCount) => refreshCount + 1)}>Retry</button>
              </div>
            ) : !visibleNotifications ? (
              <div className="notification-empty" role="status"><strong>Loading notifications…</strong></div>
            ) : !visibleNotifications.length ? (
              <div className="notification-empty"><strong>No notifications</strong><p>You are all caught up.</p></div>
            ) : visibleNotifications.map((notification) => (
              <button className="notification-item notification-item-button" key={notification.id} type="button" onClick={() => navigate(notification.page)}>
                <span className="notification-item-dot" />
                <div className="min-w-0 break-words">
                  <strong>{pageDefinitions[notification.page].title}</strong>
                  <p>{notification.message}</p>
                  <small>{notificationTime.format(new Date(notification.createdAt))} MYT</small>
                </div>
              </button>
            ))}
          </div>
        )}
      </aside>
    </>
  )
}
