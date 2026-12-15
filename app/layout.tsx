import './global.css'
import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { baseUrl, BASE_PATH } from './sitemap'

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: 'SAGAZx',
    template: '%s | SAGAZx',
  },
  description: 'Os melhores scripts para Brookhaven e outros jogos.',
  // Ícone da aba do navegador
  icons: {
    icon: `${BASE_PATH}/icon.png`,
    shortcut: `${BASE_PATH}/icon.png`,
    apple: `${BASE_PATH}/icon.png`,
  },
  // Imagem que aparece ao compartilhar o link
  openGraph: {
    title: 'SAGAZx',
    description: 'Os melhores scripts para Brookhaven e outros jogos.',
    url: baseUrl,
    siteName: 'SAGAZx',
    images: [
      {
        url: `${BASE_PATH}/icon.png`, // Usando a mesma imagem como capa
        width: 800,
        height: 600,
      },
    ],
    locale: 'pt_BR',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

const cx = (...classes: string[]) => classes.filter(Boolean).join(' ')

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="pt-BR"
      className={cx(
        'text-black bg-white dark:text-white dark:bg-black',
        GeistSans.variable,
        GeistMono.variable
      )}
    >
      <body className="antialiased">
        <main className="flex-auto min-w-0 flex flex-col">
          {children}
        </main>
      </body>
    </html>
  )
} 