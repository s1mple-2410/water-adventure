import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { activities, type Activity } from './activity-data';

export * from './activity-data';

/** Server-only: attaches a real photo when /public/images/activities/<slug>.(webp|jpg|png|avif) exists. */
export function getActivities(): Activity[] {
  const dir = path.join(process.cwd(), 'public', 'images', 'activities');
  return activities.map((a) => {
    let image: string | null = null;
    for (const ext of ['webp', 'jpg', 'jpeg', 'png', 'avif']) {
      if (fs.existsSync(path.join(dir, `${a.slug}.${ext}`))) { image = `/images/activities/${a.slug}.${ext}`; break; }
    }
    return { ...a, image };
  });
}

export const getActivity = (slug: string) => getActivities().find((a) => a.slug === slug);
