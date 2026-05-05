import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: 'CourseOS — Nanouchka',
  description: 'Plateforme de cours interactive',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        {children}
        <Toaster
          theme="dark"
          toastOptions={{
            style: {
              background: '#0f0f1a',
              border: '1px solid rgba(245,230,66,0.2)',
              color: '#e8e8f0',
              fontFamily: 'Syne, sans-serif',
            },
          }}
        />
      </body>
    </html>
  )
}
