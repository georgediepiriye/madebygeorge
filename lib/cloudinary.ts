import { v2 } from 'cloudinary';
import { connectMongoDB } from '@/lib/mongodb';
import Video from '@/models/Video';

export const cloudinary = v2;

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export type VideoCategory = 'Commercial Spec Ads' | 'Comedy & Skits' | 'Educational Explainers' | 'Stickman Animation';

export type PortfolioVideo = {
  publicId: string;
  title: string;
  category: VideoCategory;
  description: string;
  featured: boolean;
  featuredOrder: number;
  aspectRatio: '9:16' | '16:9';
  duration: number;
  createdAt: string;
  videoUrl: string;
  posterUrl: string;
};

const categories: VideoCategory[] = ['Commercial Spec Ads', 'Comedy & Skits', 'Educational Explainers', 'Stickman Animation'];

type CloudinaryVideoResource = {
  public_id: string;
  created_at: string;
  duration?: number;
  secure_url?: string;
  context?: { custom?: Record<string, string | undefined> };
};

export async function getPortfolioVideos(): Promise<PortfolioVideo[]> {
  await connectMongoDB();
  if (await Video.countDocuments() === 0 && process.env.CLOUDINARY_API_SECRET) await importExistingCloudinaryVideos();
  const records = await Video.find().sort({ featured: -1, featuredOrder: 1, createdAt: -1 }).lean();
  return records.map((record) => ({
    publicId: record.publicId,
    title: record.title,
    category: record.category as VideoCategory,
    description: record.description,
    featured: Boolean(record.featured),
    featuredOrder: record.featuredOrder ?? 0,
    aspectRatio: record.aspectRatio as '9:16' | '16:9',
    duration: record.duration ?? 0,
    createdAt: record.createdAt.toISOString(),
    videoUrl: record.videoUrl,
    posterUrl: record.posterUrl,
  }));
}

async function importExistingCloudinaryVideos() {
  const result = await cloudinary.search
    .expression('resource_type:video AND tags:portfolio_video')
    .sort_by('created_at', 'desc')
    .with_field('context')
    .max_results(100)
    .execute();
  const resources = result.resources as CloudinaryVideoResource[] ?? [];
  if (!resources.length) return;
  const operations = resources.flatMap((resource) => {
    const context = resource.context?.custom ?? {};
    const category = categories.find((item) => item === context.category?.trim());
    // Avoid silently classifying older assets with missing metadata as ads.
    if (!category) return [];
    return {
      updateOne: {
        filter: { publicId: resource.public_id },
        update: { $setOnInsert: {
          publicId: resource.public_id,
          title: context.title || resource.public_id.split('/').pop() || 'Untitled project',
          category,
          description: context.description || 'A cinematic story built for the way people watch today.',
          aspectRatio: context.aspect_ratio === '9:16' ? '9:16' : '16:9',
          duration: Number(resource.duration ?? 0),
          videoUrl: cloudinary.url(resource.public_id, { resource_type: 'video', secure: true, transformation: [{ quality: 'auto', fetch_format: 'auto' }] }),
          posterUrl: cloudinary.url(resource.public_id, { resource_type: 'video', secure: true, format: 'jpg', transformation: [{ start_offset: 'auto', width: 900, crop: 'limit', quality: 'auto' }] }),
          cloudinaryCreatedAt: resource.created_at ? new Date(resource.created_at) : new Date(),
        } },
        upsert: true,
      },
    };
  });
  if (operations.length) await Video.bulkWrite(operations);
}
