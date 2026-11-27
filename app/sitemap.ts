import type { MetadataRoute } from 'next';
import { getActivities } from '@/lib/activities';
import { site } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['', '/activities', '/locations', '/about', '/contact'].map((p) => ({ url: `${site.url}${p}` }));
  return [...pages, ...getActivities().map((a) => ({ url: `${site.url}/activities/${a.slug}` }))];
}
