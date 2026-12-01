import type { MetadataRoute } from 'next';
import { getHotelSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  try {
    const settings = await getHotelSettings();
    const baseUrl = settings.seo_site_url?.replace(/\/+$/, '');

    if (!settings.seo_allow_indexing) {
      return {
        rules: { userAgent: '*', disallow: '/' },
      };
    }

    return {
      rules: {
        userAgent: '*',
        allow: '/',
        disallow: ['/staff', '/api'],
      },
      sitemap: baseUrl ? `${baseUrl}/sitemap.xml` : undefined,
    };
  } catch {
    return {
      rules: {
        userAgent: '*',
        allow: '/',
        disallow: ['/staff', '/api'],
      },
    };
  }
}
