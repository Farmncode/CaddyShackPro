import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Providers } from './providers'
import { Toaster } from '@/components/ui/toaster'
import React from 'react'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'The CaddyShack - Golf Social Platform',
  description: 'Connect with golfers, find caddies, and improve your game with AI insights',
  keywords: ['golf', 'caddy', 'social', 'AI', 'golf course'],
  openGraph: {
    title: 'The CaddyShack',
    description: 'Golf Social Platform with AI Caddy',
    url: 'https://thecaddyshack.io',
    siteName: 'The CaddyShack',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The CaddyShack',
    description: 'Golf Social Platform with AI Caddy',
    images: ['/og-image.jpg'],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  )
}