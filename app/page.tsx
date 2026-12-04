import { getPortfolioVideos, type PortfolioVideo } from '@/lib/cloudinary';
import { PortfolioExperience } from '@/components/portfolio-experience';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let videos: PortfolioVideo[] = [];
  try {
    videos = await getPortfolioVideos();
  } catch (error) {
    // Keep the portfolio shell available during a brief database outage.
    console.error('Could not load portfolio videos for the landing page', error);
  }
  return <PortfolioExperience videos={videos} />;
}
