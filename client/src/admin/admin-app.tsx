// The admin area's root, loaded lazily at the secret path (pages/catch-all-page.tsx). Checks the
// session (GET /admin/auth/me, after one refresh) and shows the password page or the admin shell.
import { Loader2 } from 'lucide-react';
import { Route, Routes } from 'react-router';

import { ErrorState } from '@/components/content/error-state';
import { Icon } from '@/components/core/icon';
import { Toaster } from '@/components/ui/sonner';

import { AdminShell } from './components/admin-shell';
import { useAdminSession, useSessionExpiredHandler } from './hooks/use-admin-session';
import { CategoriesPage } from './pages/categories-page';
import { MediaPage } from './pages/media-page';
import { PasswordPage } from './pages/password-page';
import { PostEditorPage } from './pages/post-editor-page';
import { PostsPage } from './pages/posts-page';
import { AdminPlaceholderPage } from './pages/placeholder-page';

// Placeholder pages until each is built (docs/admin.md#pages).
const SECTIONS = [
  {
    path: 'profile',
    title: 'Profile',
    description: 'Your profile, social links, skills, projects, experience and services.',
  },
  {
    path: 'subscribers',
    title: 'Subscribers',
    description: 'Newsletter subscribers, with search, deactivation and CSV export.',
  },
] as const;

export interface AdminAppProps {
  /** The secret admin path, e.g. "/studio-…". */
  basePath: string;
}

export default function AdminApp({ basePath }: AdminAppProps) {
  useSessionExpiredHandler();
  const session = useAdminSession();

  let content;
  if (session.data === undefined) {
    content = session.isError ? (
      <main className="grid min-h-dvh place-items-center bg-ink-50 px-6">
        <title>Admin</title>
        <div className="w-full max-w-[480px]">
          <ErrorState
            title="Couldn't reach the server"
            message="Check your connection and try again."
            onRetry={() => void session.refetch()}
          />
        </div>
      </main>
    ) : (
      <main className="grid min-h-dvh place-items-center bg-ink-50">
        <title>Admin</title>
        <div role="status" className="flex items-center gap-3 text-sm text-ink-500">
          <Icon icon={Loader2} size={20} className="animate-spin" />
          Loading…
        </div>
      </main>
    );
  } else if (session.data === null) {
    content = <PasswordPage />;
  } else {
    content = (
      <Routes>
        <Route path={basePath} element={<AdminShell basePath={basePath} owner={session.data} />}>
          <Route
            index
            element={
              <AdminPlaceholderPage
                title="Dashboard"
                description="Stat cards for published posts, drafts, journal entries and active subscribers, plus your recent posts."
              />
            }
          />
          <Route path="posts" element={<PostsPage />} />
          <Route path="posts/new" element={<PostEditorPage />} />
          <Route path="posts/:id" element={<PostEditorPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="media" element={<MediaPage />} />
          {SECTIONS.map((section) => (
            <Route
              key={section.path}
              path={section.path}
              element={
                <AdminPlaceholderPage title={section.title} description={section.description} />
              }
            />
          ))}
          <Route
            path="*"
            element={
              <AdminPlaceholderPage
                title="Page not found"
                description="This admin page doesn't exist."
                action={{ label: 'Back to dashboard', href: basePath }}
              />
            }
          />
        </Route>
      </Routes>
    );
  }

  return (
    <>
      {/* Never index the admin area, whatever the host sends (docs/admin.md#where-it-lives). */}
      <meta name="robots" content="noindex, nofollow" />
      {content}
      {/* Success messages after uploads and deletes (docs/ui.md: toasts). Admin-only. */}
      <Toaster position="top-right" closeButton duration={8000} />
    </>
  );
}
