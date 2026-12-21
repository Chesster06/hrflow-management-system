import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { pagePath } from '../../config/PageDefinitions'
import { ChevronRight, X } from 'lucide-react'
import { footerMenuItems, mainMenuItems } from '../../config/NavigationMenu'
import type { NavigationItem } from '../../types/NavigationTypes'
import type { PageKey } from '../../types/PageTypes'
import { BrandLogo } from './BrandLogo'

type SidebarProps = {
  allowedPages: PageKey[]
  collapsed: boolean
  mobileOpen: boolean
  onClose: () => void
  activePage: PageKey
  onNavigate: (page: PageKey) => void
}

type SidebarMenuItemProps = {
  item: NavigationItem
  collapsed: boolean
  isExpanded?: boolean
  onToggle?: (label: string) => void
  activePage: PageKey
  onNavigate: (page: PageKey) => void
}

type SidebarMenuGroupProps = {
  items: NavigationItem[]
  collapsed: boolean
  expandedItem: string | null
  onToggle: (label: string) => void
  activePage: PageKey
  onNavigate: (page: PageKey) => void
}

const sidebarSections = [
  { label: 'MAIN NAVIGATION', items: mainMenuItems },
]

function PageLink({ page, activePage, onNavigate, children, className, title, label }: {
  label: string
  page: PageKey
  activePage: PageKey
  onNavigate: (page: PageKey) => void
  children: ReactNode
  className: string
  title?: string
}) {
  const active = page === activePage
  return <a href={pagePath(page)} title={title} aria-label={label} aria-current={active ? 'page' : undefined}
    className={active ? className + ' ' + className + '-active' : className}
    onClick={event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return
      event.preventDefault()
      onNavigate(page)
    }}>{children}</a>
}

function SidebarMenuItem({
  item,
  collapsed,
  isExpanded = false,
  onToggle,
  activePage,
  onNavigate,
}: SidebarMenuItemProps) {
  const Icon = item.icon
  if (item.pageKey) return <PageLink page={item.pageKey} activePage={activePage} onNavigate={onNavigate}
    className="sidebar-link" label={item.label} title={collapsed ? item.label : undefined}>
    <Icon size={18} strokeWidth={1.8} />
    <span className="sidebar-link-label">{item.label}</span>
  </PageLink>
  const hasSubmenu = Boolean(item.children?.length)

  return (
    <>
      <button
        className="sidebar-link"
        onClick={() => onToggle?.(item.label)}
        aria-label={item.label}
        aria-expanded={item.expandable ? isExpanded : undefined}
        title={collapsed ? item.label : undefined}
        type="button"
      >
        <Icon size={18} strokeWidth={1.8} />
        <span className="sidebar-link-label">{item.label}</span>
        {item.expandable && (
          <ChevronRight className={`sidebar-chevron ${isExpanded ? 'sidebar-chevron-open' : ''}`} size={15} />
        )}
      </button>
      {hasSubmenu && isExpanded && (
        <div className="sidebar-submenu">
          {item.children?.map((child) => {
            const ChildIcon = child.icon

            return (
              child.pageKey && <PageLink className="sidebar-submenu-link" key={child.label} label={child.label}
                page={child.pageKey} activePage={activePage} onNavigate={onNavigate}>
                <ChildIcon size={15} strokeWidth={1.8} />
                <span>{child.label}</span>
              </PageLink>
            )
          })}
        </div>
      )}
    </>
  )
}

function SidebarMenuGroup({ items, collapsed, expandedItem, onToggle, activePage, onNavigate }: SidebarMenuGroupProps) {
  return (
    <div className="sidebar-nav-list">
      {items.map((item) => (
        <SidebarMenuItem
          key={item.label}
          item={item}
          collapsed={collapsed}
          isExpanded={expandedItem === item.label}
          onToggle={onToggle}
          activePage={activePage}
          onNavigate={onNavigate}
        />
      ))}
    </div>
  )
}

export function Sidebar({ allowedPages, collapsed, mobileOpen, onClose, activePage, onNavigate }: SidebarProps) {
  const [expandedMenuLabel, setExpandedMenuLabel] = useState<string | null>(null)
  const navRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const group = mainMenuItems.find(item => item.children?.some(child => child.pageKey === activePage))
    setExpandedMenuLabel(group?.label ?? null)
  }, [activePage])
  useLayoutEffect(() => {
    if (!mobileOpen || !expandedMenuLabel) return
    const submenu = navRef.current?.querySelector('.sidebar-submenu')
    const item = submenu?.querySelector('[aria-current="page"]') ?? submenu?.firstElementChild
    item?.scrollIntoView({ block: 'nearest' })
  }, [mobileOpen, expandedMenuLabel])
  const toggleMenu = (label: string) => {
    setExpandedMenuLabel((currentLabel) => (currentLabel === label ? null : label))
  }

  return (
    <>
      <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'sidebar-mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <BrandLogo />
          <div className="brand-copy">
            <span className="brand-name">HR<span>Flow</span></span>
            <span className="brand-caption">Management system</span>
          </div>
          <button className="sidebar-close mobile-only" onClick={onClose} type="button" aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav ref={navRef} className="sidebar-nav" aria-label="Primary navigation">
          {sidebarSections.map((section) => (
            <Fragment key={section.label}>
              <span className="sidebar-section-label">{section.label}</span>
              <SidebarMenuGroup
                items={section.items.map(item => ({
                  ...item,
                  children: item.children?.filter(child => child.pageKey && allowedPages.includes(child.pageKey)),
                })).filter(item => item.pageKey || item.children?.length)}
                collapsed={collapsed}
                expandedItem={expandedMenuLabel}
                onToggle={toggleMenu}
                activePage={activePage}
                onNavigate={onNavigate}
              />
            </Fragment>
          ))}
        </nav>

        <div className="sidebar-footer">
          {footerMenuItems.map(({ label, icon: Icon, pageKey }) => (
            <PageLink className="sidebar-link" key={label} label={label} page={pageKey} activePage={activePage}
              onNavigate={onNavigate} title={collapsed ? label : undefined}>
              <Icon size={18} strokeWidth={1.8} />
              <span className="sidebar-link-label">{label}</span>
            </PageLink>
          ))}
        </div>
      </aside>
      {mobileOpen && <button className="sidebar-overlay mobile-only" onClick={onClose} aria-label="Close navigation" type="button" />}
    </>
  )
}
