import { createHash, randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { connectMongoDB } from '@/lib/mongodb';
import AnalyticsEvent from '@/models/AnalyticsEvent';
import Video from '@/models/Video';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const visitorCookie = 'mbg_visitor';
const visitorCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 60 * 60 * 24 * 180,
};

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || !['page_view', 'video_play'].includes(body.type)) {
    return NextResponse.json({ error: 'Invalid analytics event.' }, { status: 400 });
  }

  const isVideoPlay = body.type === 'video_play';
  if (isVideoPlay && (typeof body.publicId !== 'string' || body.publicId.length > 500)) {
    return NextResponse.json({ error: 'Invalid video.' }, { status: 400 });
  }

  try {
    await connectMongoDB();
    let video: { publicId: string; title: string } | null = null;
    if (isVideoPlay) {
      video = await Video.findOne({ publicId: body.publicId }).select('publicId title').lean();
      if (!video) return NextResponse.json({ error: 'Video not found.' }, { status: 404 });
    }

    const existingVisitor = request.cookies.get(visitorCookie)?.value;
    const visitorId = existingVisitor && /^[0-9a-f-]{36}$/i.test(existingVisitor) ? existingVisitor : randomUUID();
    const visitorHash = createHash('sha256').update(visitorId).digest('hex');
    await AnalyticsEvent.create({
      type: body.type,
      visitorHash,
      ...(video ? { videoPublicId: video.publicId, videoTitle: video.title } : {}),
    });

    const response = new NextResponse(null, { status: 204 });
    if (!existingVisitor) response.cookies.set(visitorCookie, visitorId, visitorCookieOptions);
    return response;
  } catch (error) {
    console.error('Could not record analytics event', error);
    return NextResponse.json({ error: 'Analytics is temporarily unavailable.' }, { status: 503 });
  }
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await connectMongoDB();
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [pageViews, videoPlays, uniqueVisitors, topVideos, daily] = await Promise.all([
      AnalyticsEvent.countDocuments({ type: 'page_view', createdAt: { $gte: since } }),
      AnalyticsEvent.countDocuments({ type: 'video_play', createdAt: { $gte: since } }),
      AnalyticsEvent.distinct('visitorHash', { type: 'page_view', createdAt: { $gte: since } }),
      AnalyticsEvent.aggregate([
        { $match: { type: 'video_play', createdAt: { $gte: since } } },
        { $group: { _id: '$videoPublicId', title: { $last: '$videoTitle' }, plays: { $sum: 1 } } },
        { $sort: { plays: -1 } },
        { $limit: 5 },
      ]),
      AnalyticsEvent.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, visits: { $sum: { $cond: [{ $eq: ['$type', 'page_view'] }, 1, 0] } }, plays: { $sum: { $cond: [{ $eq: ['$type', 'video_play'] }, 1, 0] } } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    return NextResponse.json({ pageViews, videoPlays, uniqueVisitors: uniqueVisitors.length, topVideos, daily });
  } catch (error) {
    console.error('Could not load analytics', error);
    return NextResponse.json({ error: 'Analytics is temporarily unavailable.' }, { status: 503 });
  }
}
