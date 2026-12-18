import { FileText, Image, LayoutDashboard, LogOut, Mail, Tags, User } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router';

import type { AuthOwner } from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { useLogout } from '../hooks/use-admin-session';

interface NavItem {
  /** Relative to the admin base path; "" is the dashboard. */
  to: string;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { to: '', label: 'Dashboard', icon: LayoutDashboard },
  { to: 'posts', label: 'Posts', icon: FileText },
  { to: 'categories', label: 'Categories', icon: Tags },
  { to: 'media', label: 'Media', icon: Image },
  { to: 'profile', label: 'Profile', icon: User },
  { to: 'subscribers', label: 'Subscribers', icon: Mail },
];

export interface AdminShellProps {
  basePath: string;
  owner: AuthOwner;
}

/**
 * The admin layout: side navigation (a scrolling row on small screens) and a top bar with logout.
 * Provisional look (docs/ui.md#admin-area-layout-patterns).
 */
export function AdminShell({ basePath, owner }: AdminShellProps) {
  const logout = useLogout();
  const navigate = useNavigate();

  function handleLogout() {
    logout.mutate(undefined, {
      onSuccess: () => navigate(basePath, { replace: true }),
    });
  }

  return (
    <div className="flex min-h-dvh flex-col bg-ink-50 md:flex-row">
      <aside className="border-b border-subtle bg-white md:w-60 md:shrink-0 md:border-r md:border-b-0">
        <p className="px-6 pt-5 pb-3 text-[17px] font-bold tracking-snug text-ink-900 md:pb-5">
          Admin
        </p>
        <nav aria-label="Admin">
          <ul className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
            {NAV_ITEMS.map((item) => (
              <li key={item.label} className="shrink-0">
                <NavLink
                  to={item.to ? `${basePath}/${item.to}` : basePath}
                  end={item.to === ''}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-md px-3 py-2 text-[14px] font-semibold transition duration-fast ease-out-soft',
                      focusRing,
                      isActive
                        ? 'bg-accent-600 text-white'
                        : 'text-ink-700 hover:bg-lavender-50 hover:text-ink-900',
                    )
                  }
                >
                  <Icon icon={item.icon} size={18} />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-b border-subtle bg-white px-6 py-3">
          {logout.isError ? (
            <p role="alert" className="text-[13px] text-error">
              Couldn&apos;t log out. Please try again.
            </p>
          ) : null}
          <span className="text-sm font-semibold text-ink-700">{owner.name}</span>
          <Button
            variant="secondary"
            size="sm"
            iconLeft={LogOut}
            onClick={handleLogout}
            disabled={logout.isPending}
          >
            {logout.isPending ? 'Logging out…' : 'Log out'}
          </Button>
        </header>
        <main className="flex-1 px-6 py-8 md:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
