import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { cloudinary, getPortfolioVideos } from '@/lib/cloudinary';
import { connectMongoDB } from '@/lib/mongodb';
import Video from '@/models/Video';
import { revalidatePath } from 'next/cache';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return NextResponse.json(await getPortfolioVideos());
  } catch (error) {
    console.error('Could not load portfolio videos', error);
    return NextResponse.json({ error: 'Could not reach the portfolio database. Check the MongoDB connection and Atlas network access.' }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (body?.action === 'revalidate') {
    revalidatePath('/', 'page');
    return NextResponse.json({ ok: true });
  }

  if (body?.action === 'reorder-featured') {
    const publicIds = body.publicIds;
    if (!Array.isArray(publicIds) || publicIds.some((id) => typeof id !== 'string') || new Set(publicIds).size !== publicIds.length) {
      return NextResponse.json({ error: 'Choose a valid featured video order.' }, { status: 400 });
    }
    try {
      await connectMongoDB();
      const featured = await Video.find({ featured: true }).select('publicId').lean();
      if (featured.length !== publicIds.length || featured.some((video) => !publicIds.includes(video.publicId))) {
        return NextResponse.json({ error: 'Featured videos changed. Reload the library and try again.' }, { status: 409 });
      }
      await Video.bulkWrite(publicIds.map((publicId: string, index: number) => ({
        updateOne: { filter: { publicId, featured: true }, update: { $set: { featuredOrder: index } } },
      })));
      revalidatePath('/', 'page');
      return NextResponse.json({ ok: true });
    } catch (error) {
      console.error('Could not reorder featured videos', error);
      return NextResponse.json({ error: 'Could not save the featured video order.' }, { status: 503 });
    }
  }

  if (body?.action !== 'save-metadata') return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const { publicId, title, category, description, aspectRatio } = body;
  const categories = ['Commercial Spec Ads', 'Comedy & Skits', 'Educational Explainers', 'Stickman Animation'];
  if (typeof publicId !== 'string' || !publicId || publicId.length > 500 || typeof title !== 'string' || !title.trim() || title.trim().length > 120 || !categories.includes(category) || typeof description !== 'string' || !description.trim() || description.trim().length > 240 || !['9:16', '16:9'].includes(aspectRatio)) {
    return NextResponse.json({ error: 'The video metadata is incomplete or invalid.' }, { status: 400 });
  }

  try {
    const asset = await cloudinary.api.resource(publicId, { resource_type: 'video' });
    if (!(asset.tags ?? []).includes('portfolio_video')) return NextResponse.json({ error: 'This video is not in the portfolio.' }, { status: 404 });
    await connectMongoDB();
    const videoUrl = cloudinary.url(publicId, { resource_type: 'video', secure: true, transformation: [{ quality: 'auto', fetch_format: 'auto' }] });
    const posterUrl = cloudinary.url(publicId, { resource_type: 'video', secure: true, format: 'jpg', transformation: [{ start_offset: 'auto', width: 900, crop: 'limit', quality: 'auto' }] });
    const savedVideo = await Video.findOneAndUpdate({ publicId }, {
      $set: {
        title: title.trim(), category, description: description.trim(), aspectRatio,
        duration: Number(asset.duration ?? 0), videoUrl, posterUrl,
        cloudinaryCreatedAt: asset.created_at ? new Date(asset.created_at) : new Date(),
      },
      $setOnInsert: { publicId },
    }, { upsert: true, new: true, runValidators: true });
    revalidatePath('/', 'page');
    return NextResponse.json({ ok: true, category: savedVideo?.category });
  } catch (error) {
    console.error('Could not save uploaded video metadata in Cloudinary', error);
    return NextResponse.json({ error: 'Could not save video metadata in Cloudinary.' }, { status: 502 });
  }
}
