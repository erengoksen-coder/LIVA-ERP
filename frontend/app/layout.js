import './globals.css'
import Sidebar from '../components/Sidebar'

export const metadata = {
  title: 'Liva ERP - Antigravity Dashboard',
  description: 'Next-Gen Premium ERP Dashboard for Sofa Manufacturing',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="app-container">
          <Sidebar />
          <main className="main-content">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
