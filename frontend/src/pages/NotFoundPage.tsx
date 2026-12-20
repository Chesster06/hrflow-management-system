import { House, TriangleAlert } from 'lucide-react'
import { BrandLogo } from '../components/layout/BrandLogo'
import './NotFoundPage.css'

export function NotFoundPage() {
  return <div className="not-found">
    <header><BrandLogo /><strong>HR<span>Flow</span></strong> Management System</header>
    <main>
      <div className="error-number">404</div>
      <section>
        <h1><TriangleAlert aria-hidden="true" size={26} /> Page not found</h1>
        <p>We couldn't find the page you requested. Check the address or return to your dashboard.</p>
        <a href="/dashboard"><House size={15} aria-hidden="true" /> Back to Dashboard</a>
      </section>
    </main>
    <footer>HRFlow Management System</footer>
  </div>
}
