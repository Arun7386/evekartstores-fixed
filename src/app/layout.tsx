// src/app/layout.tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import Script from 'next/script'
import './globals.css'

const inter = Inter({ subsets: ['latin'], display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'EveKart Stores — Shop Fashion, Electronics & More', template: '%s | EveKart Stores' },
  description: 'Shop 10,000+ products across Fashion, Electronics, Home, Beauty & more. Free shipping above ₹499. GST invoices. Fast delivery across India.',
  keywords: ['evekartstores', 'online shopping', 'fashion', 'electronics', 'india'],
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://evekartstores.com'),
  manifest: '/manifest.json',
  themeColor: '#6C47FF',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'EveKart' },
  openGraph: {
    type: 'website', siteName: 'EveKart Stores',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const GA4_ID = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID
  const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID

  return (
    <html lang="en">
      <body className={inter.className}>
        {children}

        {/* Google Analytics 4 */}
        {GA4_ID && <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">{`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA4_ID}', { page_path: window.location.pathname });
          `}</Script>
        </>}

        {/* Meta Pixel */}
        {PIXEL_ID && <Script id="meta-pixel" strategy="afterInteractive">{`
          !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
          n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
          document,'script','https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '${PIXEL_ID}');
          fbq('track', 'PageView');
        `}</Script>}

        {/* PWA Service Worker Registration */}
        <Script id="sw-register" strategy="afterInteractive">{`
          if ('serviceWorker' in navigator) {
            window.addEventListener('load', function() {
              navigator.serviceWorker.register('/sw.js').catch(function(err) {
                console.warn('Service worker registration failed:', err);
              });
            });
          }
        `}</Script>
      </body>
    </html>
  )
}
