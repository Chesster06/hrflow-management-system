import { useLayoutEffect, useRef, type ReactNode } from 'react'

// Keep the desktop column headings as the single source of mobile field labels.
export function DataTable({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLTableElement>(null)
  useLayoutEffect(() => {
    const table = ref.current
    if (!table?.tHead) return
    const headings = Array.from(table.tHead.rows[0].cells, cell => cell.textContent.trim())
    for (const row of table.tBodies[0].rows) {
      let column = 0
      for (const cell of row.cells) {
        const label = cell.colSpan === 1 ? headings[column] : ''
        if (cell.dataset.label !== label) cell.dataset.label = label
        column += cell.colSpan
      }
    }
  }, [children])
  return <table ref={ref} className={className}>{children}</table>
}
