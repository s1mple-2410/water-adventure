import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { updateCrmSettings } from '@/lib/crm-store';

export const runtime = 'nodejs';

const DATA_DIR = path.join(process.cwd(), '.data');
const LOGO_BIN = path.join(DATA_DIR, 'custom-logo.bin');
const LOGO_META = path.join(DATA_DIR, 'custom-logo.json');

const ALLOWED_TYPES: Record<string, string> = {
  'image/png': 'image/png',
  'image/jpeg': 'image/jpeg',
  'image/jpg': 'image/jpeg',
  'image/webp': 'image/webp',
  'image/svg+xml': 'image/svg+xml',
};

export async function GET() {
  try {
    const [buf, metaRaw] = await Promise.all([
      fs.readFile(LOGO_BIN),
      fs.readFile(LOGO_META, 'utf8'),
    ]);
    const meta = JSON.parse(metaRaw) as { contentType?: string };
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': meta.contentType || 'image/png',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'No custom logo uploaded.' }, { status: 404 });
  }
}

export async function POST(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;

  const formData = await req.formData().catch(() => null);
  const file = formData?.get('file');
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: 'Please select an image file.' }, { status: 400 });
  }

  const contentType = ALLOWED_TYPES[file.type];
  if (!contentType) {
    return NextResponse.json({ error: 'Only PNG, JPG, WebP, or SVG images are supported.' }, { status: 400 });
  }
  if (file.size > 2 * 1024 * 1024) {
    return NextResponse.json({ error: 'Logo file must be 2 MB or smaller.' }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  await fs.mkdir(DATA_DIR, { recursive: true });
  await Promise.all([
    fs.writeFile(LOGO_BIN, bytes),
    fs.writeFile(LOGO_META, JSON.stringify({ contentType, updatedAt: new Date().toISOString() }), 'utf8'),
  ]);

  const logoUrl = `/api/crm/logo?v=${Date.now()}`;
  const settings = await updateCrmSettings({ logoUrl });
  return NextResponse.json({ logoUrl, settings });
}

export async function DELETE() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  await fs.rm(LOGO_BIN, { force: true }).catch(() => {});
  await fs.rm(LOGO_META, { force: true }).catch(() => {});
  const settings = await updateCrmSettings({ logoUrl: '/images/water-adventure-logo.png' });
  return NextResponse.json({ logoUrl: settings.logoUrl, settings });
}
