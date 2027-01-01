//No substantial AI generated code
import { requireRole } from '@/server/auth/guards';

// Admin-only guard for every /admin page. Non-Admins get the Forbidden page.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole('admin');

  return <>{children}</>;
}
