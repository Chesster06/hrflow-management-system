import { useState } from 'react'

function App() {
  const [open, setOpen] = useState(false)

  return (
    <main className="page-content">
      <p className="brand-caption">HRFlow</p>
      <h1>Human resources workspace</h1>
      <button type="button" onClick={() => setOpen(current => !current)}>
        {open ? 'Close workspace' : 'Open workspace'}
      </button>
      {open && <p role="status">Workspace ready.</p>}
    </main>
  )
}

export default App
