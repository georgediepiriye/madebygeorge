import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { cloudinary } from '@/lib/cloudinary';
import { connectMongoDB } from '@/lib/mongodb';
import Video from '@/models/Video';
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
  await connectMongoDB();
  await Video.deleteOne({ publicId });
  revalidatePath('/');
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await context.params;
  let publicId: string;
  try { publicId = decodeURIComponent(id); } catch { return NextResponse.json({ error: 'Invalid video ID' }, { status: 400 }); }
  const body = await request.json().catch(() => null);
  const title = typeof body?.title === 'string' ? body.title.trim() : undefined;
  const description = typeof body?.description === 'string' ? body.description.trim() : undefined;
  const featured = typeof body?.featured === 'boolean' ? body.featured : undefined;
  if (!publicId || publicId.length > 500) return NextResponse.json({ error: 'Invalid video ID' }, { status: 400 });
  if (!title && !description && featured === undefined) return NextResponse.json({ error: 'No video details were provided.' }, { status: 400 });
  if (title !== undefined && (!title || title.length > 120)) return NextResponse.json({ error: 'Title must be between 1 and 120 characters.' }, { status: 400 });
  if (description !== undefined && (!description || description.length > 240)) return NextResponse.json({ error: 'Description must be between 1 and 240 characters.' }, { status: 400 });

  try {
    const asset = await cloudinary.api.resource(publicId, { resource_type: 'video' });
    if (!(asset.tags ?? []).includes('portfolio_video')) return NextResponse.json({ error: 'This video is not in the portfolio.' }, { status: 404 });
    await connectMongoDB();
    const fields = Object.fromEntries(Object.entries({ title, description, featured }).filter(([, value]) => value !== undefined));
    const updatedVideo = await Video.findOneAndUpdate({ publicId }, { $set: fields }, { new: true, runValidators: true });
    if (!updatedVideo) return NextResponse.json({ error: 'Portfolio video record was not found in MongoDB.' }, { status: 404 });
    revalidatePath('/', 'page');
    return NextResponse.json({ ok: true, title: updatedVideo.title, description: updatedVideo.description, featured: Boolean(updatedVideo.featured) });
  } catch (error) {
    console.error('Could not update video details', error);
    return NextResponse.json({ error: 'Could not update the video details.' }, { status: 502 });
  }
}
