import { redirect } from 'next/navigation';
import { getSession } from '@/server/auth';
import { getAdminSnapshot, usingDatabase } from '@/server/repository';
import { AdminDashboard } from '@/components/admin/dashboard';
export const dynamic = 'force-dynamic';
export default async function AdminPage() {
  if (!(await getSession())) redirect('/admin/login/');
  let snapshot;
  try {
    snapshot = await getAdminSnapshot();
  } catch (error) {
    console.error('[admin] Could not read the database:', error);
    // Only signed-in admins see this; database error messages never include the password.
    const reason = error instanceof Error ? error.message : String(error);
    return (
      <main className="admin-login">
        <div className="admin-login-card">
          <h1>Database unavailable</h1>
          <p>
            The admin workspace could not read the database, so nothing is shown to avoid editing stale
            data. Fix the database settings in the .env file in the app folder on the server, restart the
            app, then reload this page.
          </p>
          <p className="admin-error" role="alert">
            {reason}
          </p>
        </div>
      </main>
    );
  }
  return <AdminDashboard initialData={snapshot} database={usingDatabase()} />;
}
