import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'GenCreator Studio',
    template: '%s · GenCreator Studio',
  },
  description:
    'Open-source Next.js studio template for the Creator Intelligence System (CIS). Author in your agent workspace, audit brand voice, adapt channels, and inspect SHA-256 attestation payloads with zero required env vars.',
  metadataBase: new URL('https://gencreator-studio.vercel.app'),
  openGraph: {
    title: 'GenCreator Studio',
    description: 'Open-source content studio and attestation template on CIS. MIT licensed.',
    url: 'https://gencreator-studio.vercel.app',
    siteName: 'GenCreator Studio',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GenCreator Studio',
    description: 'Open-source content studio and attestation template on CIS. MIT licensed.',
  },
}

export const viewport: Viewport = {
  themeColor: '#0a0a0b',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-void text-ink antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-tech-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-void"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  )
}
