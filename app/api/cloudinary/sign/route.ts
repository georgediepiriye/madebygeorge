import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { cloudinary } from '@/lib/cloudinary';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const { title, category, description, aspectRatio } = body ?? {};
  const categories = ['Commercial Spec Ads', 'Comedy & Skits', 'Educational Explainers', 'Stickman Animation'];
  if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim() || !categories.includes(category) || !['9:16', '16:9'].includes(aspectRatio)) {
    return NextResponse.json({ error: 'Complete all project details before uploading.' }, { status: 400 });
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const params = {
    timestamp,
    tags: 'portfolio_video',
    context: `title=${title.trim()}|category=${category}|description=${description.trim()}|aspect\_ratio=${aspectRatio}`,
  };
  const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
  return NextResponse.json({ ...params, signature, apiKey: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY, cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME });
}
