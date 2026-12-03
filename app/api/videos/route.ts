import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { cloudinary, getPortfolioVideos } from '@/lib/cloudinary';
import { revalidatePath } from 'next/cache';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json(await getPortfolioVideos());
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (body?.action === 'revalidate') {
    revalidatePath('/', 'page');
    return NextResponse.json({ ok: true });
  }

  if (body?.action !== 'save-metadata') return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const { publicId, title, category, description, aspectRatio } = body;
  const categories = ['Commercial Spec Ads', 'Comedy & Skits', 'Educational Explainers'];
  if (typeof publicId !== 'string' || !publicId || publicId.length > 500 || typeof title !== 'string' || !title.trim() || title.trim().length > 120 || !categories.includes(category) || typeof description !== 'string' || !description.trim() || description.trim().length > 240 || !['9:16', '16:9'].includes(aspectRatio)) {
    return NextResponse.json({ error: 'The video metadata is incomplete or invalid.' }, { status: 400 });
  }

  try {
    const asset = await cloudinary.api.resource(publicId, { resource_type: 'video' });
    if (!(asset.tags ?? []).includes('portfolio_video')) return NextResponse.json({ error: 'This video is not in the portfolio.' }, { status: 404 });
    const escapeValue = (value: string) => value.replace(/[\\|=]/g, '\\$&');
    const context = [
      `title=${escapeValue(title.trim())}`,
      `category=${escapeValue(category)}`,
      `description=${escapeValue(description.trim())}`,
      `aspect_ratio=${aspectRatio}`,
    ].join('|');
    await cloudinary.uploader.add_context(context, [publicId], { resource_type: 'video' });
    const updatedAsset = await cloudinary.api.resource(publicId, { resource_type: 'video' });
    if (updatedAsset.context?.custom?.title !== title.trim()) {
      return NextResponse.json({ error: 'Cloudinary did not save the video title. Please try again.' }, { status: 502 });
    }
    revalidatePath('/', 'page');
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Could not save uploaded video metadata in Cloudinary', error);
    return NextResponse.json({ error: 'Could not save video metadata in Cloudinary.' }, { status: 502 });
  }
}
