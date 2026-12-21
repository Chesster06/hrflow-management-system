import { footerMenuItems, mainMenuItems } from './NavigationMenu'

export const fixedSidebarPages = [...mainMenuItems, ...footerMenuItems].flatMap(item =>
  item.pageKey ? [item.pageKey] : [])

export const departmentPermissionCategories = mainMenuItems.flatMap(item =>
  item.children ? [{
    name: item.label,
    icon: item.icon,
    pages: item.children.flatMap(child => child.pageKey ? [child.pageKey] : []),
  }] : [])
