import { isAdmin } from '@/lib/auth';
import { AdminDashboard } from '@/components/admin-dashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (!(await isAdmin())) return <AdminDashboard initialVideos={[]} authenticated={false} />;
  return <AdminDashboard initialVideos={[]} authenticated />;
}
