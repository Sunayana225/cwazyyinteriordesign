import { MotionProvider } from '@/components/MotionProvider';
import './globals.css'
import { Inter, Cormorant_Garamond } from 'next/font/google'
import Navbar from '@/components/Navbar'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-cormorant',
})

export const metadata = {
  title: {
    default: 'Alvéo — The Atelier',
    template: '%s | Alvéo',
  },
  description: 'Bespoke closet architecture. Designed for your collection, built for your space.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${cormorant.variable}`}>
      <body className="font-sans antialiased selection:bg-[rgba(201,168,124,0.3)]">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] bg-[#1c1917] text-[#fafaf9] px-5 py-3 text-xs uppercase tracking-[0.1em] border border-[rgba(168,162,158,0.2)]">Skip to content</a>
        <MotionProvider><Navbar />{children}</MotionProvider>
      </body>
    </html>
  )
}