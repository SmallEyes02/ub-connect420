import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'

const inter = Inter({ 
  subsets: ['latin'],
  display: 'swap',
})

export const metadata = {
  title: 'UB CampusConnect - Buy. Sell. Connect on Campus.',
  description: 'Student marketplace for University of Botswana',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-sans bg-white antialiased" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  )
}
