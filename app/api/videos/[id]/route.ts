import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { cloudinary } from '@/lib/cloudinary';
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

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await context.params;
  let publicId: string;
  try { publicId = decodeURIComponent(id); } catch { return NextResponse.json({ error: 'Invalid video ID' }, { status: 400 }); }
  const body = await request.json().catch(() => null);
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  if (!publicId || publicId.length > 500) return NextResponse.json({ error: 'Invalid video ID' }, { status: 400 });
  if (!title || title.length > 120) return NextResponse.json({ error: 'Title must be between 1 and 120 characters.' }, { status: 400 });

  try {
    const asset = await cloudinary.api.resource(publicId, { resource_type: 'video' });
    if (!(asset.tags ?? []).includes('portfolio_video')) return NextResponse.json({ error: 'This video is not in the portfolio.' }, { status: 404 });
    const escapedTitle = title.replace(/[\\|=]/g, '\\$&');
    await cloudinary.uploader.add_context(`title=${escapedTitle}`, [publicId], { resource_type: 'video' });
    const updatedAsset = await cloudinary.api.resource(publicId, { resource_type: 'video' });
    const savedTitle = updatedAsset.context?.custom?.title;
    if (savedTitle !== title) {
      console.error('Cloudinary title verification failed', { publicId, expected: title, saved: savedTitle });
      return NextResponse.json({ error: 'Cloudinary did not save the new title. Please try again.' }, { status: 502 });
    }
    revalidatePath('/', 'page');
    return NextResponse.json({ ok: true, title: savedTitle });
  } catch (error) {
    console.error('Could not update video title in Cloudinary', error);
    return NextResponse.json({ error: 'Could not update the title in Cloudinary.' }, { status: 502 });
  }
}
