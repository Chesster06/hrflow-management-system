import { useState } from 'react'
import { BrandLogo } from './components/layout/BrandLogo'

function App() {
  const [open, setOpen] = useState(false)

  return (
    <main className="page-content">
      <div className="brand-lockup">
        <BrandLogo />
        <p className="brand-caption">HRFlow</p>
      </div>
      <h1>Human resources workspace</h1>
      <button type="button" onClick={() => setOpen(current => !current)}>
        {open ? 'Close workspace' : 'Open workspace'}
      </button>
      {open && <p role="status">Workspace ready.</p>}
    </main>
  )
}

export default App
