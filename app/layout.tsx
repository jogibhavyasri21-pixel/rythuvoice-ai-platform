import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import '@fontsource/noto-sans-telugu'
import '@fontsource/noto-sans-devanagari'
import '@fontsource/noto-sans-tamil'
import '@fontsource/noto-sans-kannada'
import './globals.css'

export const metadata: Metadata = {
  title: 'RythuVoice — Your Farm. Your Language. Your Voice.',
  description: 'A thoughtful, voice-first farming companion. Get crop guidance, manage your fields, and explore farm tools in Telugu, Hindi, English, Tamil and Kannada.',
  generator: 'RythuVoice',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
