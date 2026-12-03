import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { v2 as cloudinary } from 'cloudinary';
import { revalidatePath } from 'next/cache';

export const runtime = 'nodejs';

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await context.params;
  let publicId: string;
  try { publicId = decodeURIComponent(id); } catch { return NextResponse.json({ error: 'Invalid video ID' }, { status: 400 }); }
  if (!publicId || publicId.length > 500) return NextResponse.json({ error: 'Invalid video ID' }, { status: 400 });
  const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'video', invalidate: true });
  if (result.result !== 'ok' && result.result !== 'not found') return NextResponse.json({ error: 'Cloudinary could not delete this video.' }, { status: 502 });
  revalidatePath('/');
  return NextResponse.json({ ok: true });
}
