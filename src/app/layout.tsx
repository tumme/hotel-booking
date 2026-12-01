import type { Metadata, Viewport } from 'next';
import { Prompt } from 'next/font/google';
import { getHotelSettings } from '@/lib/db';
import { HOTEL_INFO } from '@/lib/types';
import './globals.css';

const prompt = Prompt({
  subsets: ['thai', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-prompt',
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const settings = await getHotelSettings();
    const title = settings.seo_title || `${settings.name} | จองห้องพักออนไลน์`;
    const description = settings.seo_description || settings.tagline;
    const keywords = settings.seo_keywords
      ? settings.seo_keywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean)
      : undefined;

    const ogImage = settings.seo_og_image || settings.hero_image || '/images/hero.jpg';
    const isHttpOg = ogImage.startsWith('http://') || ogImage.startsWith('https://') || ogImage.startsWith('/');

    let metadataBase: URL | undefined;
    if (settings.seo_site_url) {
      try {
        metadataBase = new URL(settings.seo_site_url);
      } catch {
        metadataBase = undefined;
      }
    }

    return {
      metadataBase,
      title: {
        default: title,
        template: `%s | ${settings.name}`,
      },
      description,
      keywords,
      robots: {
        index: settings.seo_allow_indexing,
        follow: settings.seo_allow_indexing,
      },
      openGraph: {
        type: 'website',
        locale: 'th_TH',
        siteName: settings.name,
        title,
        description,
        images: isHttpOg ? [{ url: ogImage, width: 1200, height: 630, alt: settings.name }] : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: isHttpOg ? [ogImage] : undefined,
      },
      verification: settings.seo_google_verification
        ? { google: settings.seo_google_verification }
        : undefined,
    };
  } catch {
    return {
      title: `${HOTEL_INFO.name} | จองห้องพักออนไลน์`,
      description: HOTEL_INFO.tagline,
    };
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1F4E46',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={prompt.variable}>
      <body className="font-sans antialiased bg-[#FAF8F5] text-[#1C1917] min-h-screen">
        {children}
      </body>
    </html>
  );
}
