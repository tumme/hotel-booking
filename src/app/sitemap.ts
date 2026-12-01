import type { MetadataRoute } from 'next';
import { getHotelSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let baseUrl = 'https://hotel-booking-ochre-ten.vercel.app';
  try {
    const settings = await getHotelSettings();
    if (settings.seo_site_url) {
      baseUrl = settings.seo_site_url.replace(/\/+$/, '');
    }
  } catch {
    // fallback to default URL
  }

  const now = new Date();
  return [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/search`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/manage`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];
}
