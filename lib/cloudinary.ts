import { v2 } from 'cloudinary';

export const cloudinary = v2;

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export type VideoCategory = 'Commercial Spec Ads' | 'Comedy & Skits' | 'Educational Explainers';

export type PortfolioVideo = {
  publicId: string;
  title: string;
  category: VideoCategory;
  description: string;
  aspectRatio: '9:16' | '16:9';
  duration: number;
  createdAt: string;
};

const categories: VideoCategory[] = ['Commercial Spec Ads', 'Comedy & Skits', 'Educational Explainers'];

type CloudinaryVideoResource = {
  public_id: string;
  created_at: string;
  duration?: number;
  context?: { custom?: Record<string, string | undefined> };
};

export async function getPortfolioVideos(): Promise<PortfolioVideo[]> {
  if (!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_SECRET) return [];
  try {
    const result = await cloudinary.search
      .expression('resource_type:video AND tags:portfolio_video')
      .sort_by('created_at', 'desc')
      .with_field('context')
      .max_results(100)
      .execute();
    return (result.resources as CloudinaryVideoResource[] ?? []).map((resource) => {
      const context = resource.context?.custom ?? {};
      const category = categories.find((item) => item === context.category) ?? 'Commercial Spec Ads';
      return {
        publicId: resource.public_id,
        title: context.title || resource.public_id.split('/').pop() || 'Untitled project',
        category,
        description: context.description || 'A cinematic story built for the way people watch today.',
        aspectRatio: context.aspect_ratio === '9:16' ? '9:16' : '16:9',
        duration: Number(resource.duration ?? 0),
        createdAt: resource.created_at,
      };
    });
  } catch (error) {
    console.error('Could not load portfolio videos from Cloudinary', error);
    return [];
  }
}
