import { LayoutDashboard } from 'lucide-react'

export function DashboardCanvas() {
  return (
    <div className="dashboard-canvas">
      <div className="canvas-grid canvas-grid-left" />
      <div className="canvas-grid canvas-grid-right" />
      <div className="canvas-center">
        <div className="canvas-icon"><LayoutDashboard size={26} strokeWidth={1.5} /></div>
        <h2>Dashboard canvas</h2>
        <p>Your dashboard components will appear here.</p>
      </div>
    </div>
  )
}
