import { getPortfolioVideos } from '@/lib/cloudinary';
import { PortfolioExperience } from '@/components/portfolio-experience';

export const revalidate = 60;

export default async function HomePage() {
  const videos = await getPortfolioVideos();
  return <PortfolioExperience videos={videos} />;
}
