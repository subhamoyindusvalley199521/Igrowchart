import type {Metadata} from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.igrowlearningsociety.in'),
  title: 'Forex & Crypto Charts, Demo Trading and Analysis | IGROW',
  description: 'Explore interactive forex and cryptocurrency charts, technical analysis tools, trading education and a simulated demo account with $2,000 in virtual funds.',
  openGraph: {
    title: 'Forex & Crypto Charts, Demo Trading and Analysis | IGROW',
    description: 'Explore interactive forex and cryptocurrency charts, technical analysis tools, trading education and a simulated demo account with $2,000 in virtual funds.',
    siteName: 'IGROW Learning Society',
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Forex & Crypto Charts, Demo Trading and Analysis | IGROW',
    description: 'Explore interactive forex and cryptocurrency charts, technical analysis tools, trading education and a simulated demo account with $2,000 in virtual funds.',
  },
  icons: {
    icon: '/favicon-96x96.png',
    shortcut: '/favicon-96x96.png',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'EducationalOrganization',
              name: 'IGROW Learning Society',
              url: 'https://www.igrowlearningsociety.in/',
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'IGROW Learning Society',
              url: 'https://www.igrowlearningsociety.in/',
              inLanguage: 'en',
            }),
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Space+Grotesk:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon-96x96.png" type="image/png" sizes="96x96" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
      </head>
      <body className="font-body antialiased bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}