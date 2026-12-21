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

// Source fields arrive from the browser, so only short, plain labels are
// accepted. Anything else is dropped rather than stored.
function cleanTag(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9._-]{0,63}$/.test(cleaned) ? cleaned : undefined;
}

function cleanHost(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value.trim().toLowerCase().replace(/^www\./, '');
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(cleaned) && cleaned.length <= 100 ? cleaned : undefined;
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || !['page_view', 'video_play'].includes(body.type)) {
    return NextResponse.json({ error: 'Invalid analytics event.' }, { status: 400 });
  }

  const isVideoPlay = body.type === 'video_play';
  if (isVideoPlay && (typeof body.publicId !== 'string' || body.publicId.length > 500)) {
    return NextResponse.json({ error: 'Invalid video.' }, { status: 400 });
  }

  // Exclude portfolio-owner testing while the admin session is active.
  if (await isAdmin()) return new NextResponse(null, { status: 204 });

  try {
    await connectMongoDB();
    let video: { publicId: string; title: string } | null = null;
    if (isVideoPlay) {
      video = await Video.findOne({ publicId: body.publicId }).select('publicId title').lean();
      if (!video) return NextResponse.json({ error: 'Video not found.' }, { status: 404 });
    }

    const existingVisitor = request.cookies.get(visitorCookie)?.value;
    const cookieVisitorId = existingVisitor && /^[0-9a-f-]{36}$/i.test(existingVisitor) ? existingVisitor : undefined;
    const suppliedVisitorId = typeof body.visitorId === 'string' && /^[0-9a-f-]{36}$/i.test(body.visitorId) ? body.visitorId : undefined;
    const visitorId = cookieVisitorId ?? suppliedVisitorId ?? randomUUID();
    const visitorHash = createHash('sha256').update(visitorId).digest('hex');
    const shouldSetVisitorCookie = !cookieVisitorId;
    const traffic = {
      source: cleanTag(body.source) ?? 'direct',
      medium: cleanTag(body.medium),
      campaign: cleanTag(body.campaign),
      referrerHost: cleanHost(body.referrerHost),
    };
    if (body.type === 'page_view') {
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      const alreadyCountedToday = await AnalyticsEvent.exists({
        type: 'page_view', visitorHash, createdAt: { $gte: today },
      });
      if (!alreadyCountedToday) await AnalyticsEvent.create({ type: 'page_view', visitorHash, ...traffic });
    } else {
      await AnalyticsEvent.create({
        type: body.type,
        visitorHash,
        ...traffic,
        ...(video ? { videoPublicId: video.publicId, videoTitle: video.title } : {}),
      });
    }

    const response = NextResponse.json({ ok: true, visitorId });
    if (shouldSetVisitorCookie) response.cookies.set(visitorCookie, visitorId, visitorCookieOptions);
    return response;
  } catch (error) {
    console.error('Could not record analytics event', error);
    return NextResponse.json({ error: 'Analytics is temporarily unavailable.' }, { status: 503 });
  }
}

export async function DELETE() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    await connectMongoDB();
    const result = await AnalyticsEvent.deleteMany({});
    return NextResponse.json({ ok: true, deleted: result.deletedCount });
  } catch (error) {
    console.error('Could not clear analytics', error);
    return NextResponse.json({ error: 'Could not clear analytics right now.' }, { status: 503 });
  }
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await connectMongoDB();
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [videoPlays, uniqueVisitors, topVideos, daily, sources] = await Promise.all([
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
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, visitors: { $addToSet: { $cond: [{ $eq: ['$type', 'page_view'] }, '$visitorHash', null] } }, plays: { $sum: { $cond: [{ $eq: ['$type', 'video_play'] }, 1, 0] } } } },
        { $project: { _id: 1, visits: { $size: { $filter: { input: '$visitors', as: 'visitor', cond: { $ne: ['$$visitor', null] } } } }, plays: 1 } },
        { $sort: { _id: 1 } },
      ]),
      // Visits and plays grouped by traffic source. Visits count each
      // browser once per UTC day, matching the daily-visits metric, even
      // if duplicate page-view events were recorded. Events from before
      // source tracking existed have no source and group under "unknown".
      AnalyticsEvent.aggregate([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: {
              source: { $ifNull: ['$source', 'unknown'] },
              day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              visitor: '$visitorHash',
            },
            hasVisit: { $max: { $cond: [{ $eq: ['$type', 'page_view'] }, 1, 0] } },
            plays: { $sum: { $cond: [{ $eq: ['$type', 'video_play'] }, 1, 0] } },
            campaigns: { $addToSet: '$campaign' },
          },
        },
        {
          $group: {
            _id: '$_id.source',
            visits: { $sum: '$hasVisit' },
            plays: { $sum: '$plays' },
            campaignSets: { $addToSet: '$campaigns' },
          },
        },
        {
          $project: {
            _id: 1,
            visits: 1,
            plays: 1,
            campaigns: {
              $filter: {
                input: {
                  $reduce: {
                    input: '$campaignSets',
                    initialValue: [],
                    in: { $setUnion: ['$$value', '$$this'] },
                  },
                },
                as: 'campaign',
                cond: { $ne: ['$$campaign', null] },
              },
            },
          },
        },
        { $sort: { visits: -1, plays: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const visitDays = daily.reduce((total: number, day: { visits: number }) => total + day.visits, 0);
    return NextResponse.json({ visitDays, videoPlays, uniqueVisitors: uniqueVisitors.length, topVideos, daily, sources });
  } catch (error) {
    console.error('Could not load analytics', error);
    return NextResponse.json({ error: 'Analytics is temporarily unavailable.' }, { status: 503 });
  }
}
