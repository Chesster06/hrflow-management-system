import { useEffect, useLayoutEffect, useState } from 'react'
import { DashboardHeader } from './components/layout/DashboardHeader'
import { Sidebar } from './components/layout/Sidebar'
import { fixedSidebarPages } from './config/DepartmentPermissionCategories'
import { pageDefinitions, pageFromPath, pagePath } from './config/PageDefinitions'
import { NotFoundPage } from './pages/NotFoundPage'
import { LoginPage } from './pages/LoginPage'
import { PageRouter } from './pages/PageRouter'
import { LoadingState } from './components/pages/LoadingState'
import type { PageKey } from './types/PageTypes'
import { api, setActiveEmployee, type Session } from './api/Api'
import type { Employee } from './types/EmployeeTypes'

const SESSION_IDLE_TIMEOUT_MS = 5 * 60 * 1000
const SESSION_REVALIDATE_INTERVAL_MS = 10 * 1000

function permittedPages(employee: Employee) {
  return (Object.keys(pageDefinitions) as PageKey[]).filter(page =>
    employee.role === 'admin' || fixedSidebarPages.includes(page) || employee.permissions?.includes(page))
}

function App() {
  const [path, setPath] = useState(window.location.pathname)
  const page = pageFromPath(path)
  const [editing, setEditing] = useState(false)
  const [pendingPage, setPendingPage] = useState<PageKey | null>(null)
  function navigate(destination: string, replace = false) {
    if (window.location.pathname !== destination) {
      if (replace) window.history.replaceState(null, '', destination)
      else window.history.pushState(null, '', destination)
      if (window.matchMedia('(max-width: 1024px)').matches) window.scrollTo(0, 0)
    }
    setPath(destination)
    setPendingPage(null)
    setEditing(false)
  }
  useEffect(() => {
    function onPop() {
      if (editing && pageFromPath(location.pathname) !== page &&
          !window.confirm('Discard unsaved profile changes?')) {
        window.history.pushState(null, '', path)
        return
      }
      setPendingPage(null)
      if (pageFromPath(location.pathname) !== page) setEditing(false)
      setPath(location.pathname)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [editing, page, path])
  const [session, setSession] = useState<Session | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    const expire = () => {
      setSession({ employee: null, setupRequired: false })
      setError('')
      if (window.location.pathname !== '/') {
        window.history.replaceState(null, '', '/')
        setPath('/')
      }
    }
    api<Session>('/auth/session').then(value => {
      if (active) setSession(value)
    }).catch(error => {
      if (active) setError(error.message)
    })
    window.addEventListener('session-expired', expire)
    return () => {
      active = false
      window.removeEventListener('session-expired', expire)
    }
  }, [])

  const employeeId = session?.employee?.id
  const allowedPages = session?.employee ? permittedPages(session.employee) : []
  const missing = !page || (Boolean(employeeId) && !allowedPages.includes(page))
  useEffect(() => {
    if (!employeeId || missing) {
      setEditing(false)
      setPendingPage(null)
    }
    if (employeeId && path === '/') {
      window.history.replaceState(null, '', '/dashboard' + location.search + location.hash)
      setPath('/dashboard')
    }
    document.title = missing ? '404 | HRFlow' : employeeId && page
      ? pageDefinitions[page].title + ' | HRFlow' : 'HRFlow'
  }, [employeeId, missing, page, path])
  useLayoutEffect(() => {
    setActiveEmployee(employeeId)
    return () => setActiveEmployee()
  }, [employeeId])

  useEffect(() => {
    if (!employeeId) return
    let active = true
    let checking = false
    async function revalidate() {
      if (checking || document.hidden) return
      checking = true
      try {
        const latest = await api<Session>('/auth/session')
        if (active) setSession(current => current?.employee?.id === employeeId ? latest : current)
      } catch {
        // A network failure can be temporary. Unauthorized responses already expire the session.
      } finally {
        checking = false
      }
    }
    const timer = window.setInterval(revalidate, SESSION_REVALIDATE_INTERVAL_MS)
    window.addEventListener('focus', revalidate)
    document.addEventListener('visibilitychange', revalidate)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', revalidate)
      document.removeEventListener('visibilitychange', revalidate)
    }
  }, [employeeId])

  useEffect(() => {
    if (!employeeId) return
    let timeout = 0

    const expireForInactivity = () => {
      void api('/auth/logout', 'POST').catch(() => undefined)
      window.dispatchEvent(new Event('session-expired'))
    }
    const resetTimer = () => {
      window.clearTimeout(timeout)
      timeout = window.setTimeout(expireForInactivity, SESSION_IDLE_TIMEOUT_MS)
    }
    const activityEvents: Array<keyof WindowEventMap> = [
      'pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel', 'scroll',
    ]
    activityEvents.forEach(event => window.addEventListener(event, resetTimer, { passive: true }))
    resetTimer()
    return () => {
      window.clearTimeout(timeout)
      activityEvents.forEach(event => window.removeEventListener(event, resetTimer))
    }
  }, [employeeId])

  async function signOut() {
    try {
      await api('/auth/logout', 'POST')
      navigate('/', true)
      setSession({ employee: null, setupRequired: false })
      setError('')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to sign out.')
    }
  }

  if (!page || missing) return <NotFoundPage />
  if (!session) return <main className="page-content">
    {error ? <div className="app-toast app-toast-error" role="alert"><span>{error}</span><button className="app-toast-action" onClick={() => window.location.reload()}>Retry</button></div>
      : <LoadingState label="Opening HRFlow…" />}
  </main>
  if (!session.employee) return <LoginPage setupRequired={session.setupRequired} onLogin={value => { setError(''); setSession(value) }} />
  return <>
    {error && <div className="app-toast app-toast-error" role="alert"><span>{error}</span></div>}
    <Workspace
      key={session.employee.id}
      employee={session.employee}
      activePage={page}
      allowedPages={allowedPages}
      onNavigate={target => navigate(pagePath(target))}
      editing={editing}
      setEditing={setEditing}
      pendingPage={pendingPage}
      setPendingPage={setPendingPage}
      signOut={signOut}
      onEmployeeUpdated={employee => setSession(current => current?.employee?.id === employee.id ? { ...current, employee } : current)}
    />
  </>
}

type WorkspaceProps = {
  activePage: PageKey
  allowedPages: PageKey[]
  onNavigate: (page: PageKey) => void
  editing: boolean
  setEditing: (value: boolean) => void
  pendingPage: PageKey | null
  setPendingPage: (page: PageKey | null) => void
  employee: Employee
  signOut: () => void
  onEmployeeUpdated: (employee: Employee) => void
}

function Workspace({ employee, signOut, onEmployeeUpdated, activePage, allowedPages,
  onNavigate, editing, setEditing, pendingPage, setPendingPage }: WorkspaceProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  useEffect(() => { setMobileOpen(false) }, [activePage])
  const closeMobileMenu = () => setMobileOpen(false)
  const openMobileMenu = () => setMobileOpen(true)
  const toggleSidebar = () => setCollapsed((value) => !value)
  const navigateToPage = (page: PageKey) => {
    if (!allowedPages.includes(page)) return
    if (activePage === page) return closeMobileMenu()
    if (activePage === 'employee-profile' && editing) {
      setPendingPage(page)
      return
    }

    onNavigate(page)
    closeMobileMenu()
  }

  return (
    <div className={`app-shell min-h-screen ${collapsed ? 'sidebar-is-collapsed' : ''}`}>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Sidebar
        allowedPages={allowedPages}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onClose={closeMobileMenu}
        activePage={activePage}
        onNavigate={navigateToPage}
      />
      <div className="app-main" id="main-content" tabIndex={-1}>
        <DashboardHeader
          employee={employee}
          allowedPages={allowedPages}
          collapsed={collapsed}
          pageTitle={pageDefinitions[activePage].title}
          onMenuClick={openMobileMenu}
          onToggleCollapse={toggleSidebar}
          onNavigate={navigateToPage}
          onSignOut={signOut}
        />
        <PageRouter
          page={activePage}
          allowedPages={allowedPages}
          onNavigate={navigateToPage}
          employee={employee}
          onEmployeeUpdated={onEmployeeUpdated}
          onEmployeeProfileEditStateChange={setEditing}
          pendingEmployeeProfileNavigation={pendingPage}
          onCancelEmployeeProfileNavigation={() => setPendingPage(null)}
          onCompleteEmployeeProfileNavigation={onNavigate}
          onSignOut={signOut}
        />
      </div>
    </div>
  )
}

export default App
