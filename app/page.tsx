import { getPortfolioVideos } from '@/lib/cloudinary';
import { PortfolioExperience } from '@/components/portfolio-experience';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const videos = await getPortfolioVideos();
  return <PortfolioExperience videos={videos} />;
}
