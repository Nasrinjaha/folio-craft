// The public site's frame: skip link, sticky SiteNav, the page, SiteFooter (docs/ui.md#page-shell).
// The admin area and the dev gallery sit outside it.
import type { ReactNode } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';

import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { SiteFooter } from './site-footer';
import { SiteNav } from './site-nav';

/** The frame around any public page; also wraps "Page not found" from the catch-all route. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#content"
        className={cn(
          'sr-only rounded-md bg-white px-4 py-2 text-sm font-semibold text-ink-900 shadow-md',
          'focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50',
          focusRing,
        )}
      >
        Skip to content
      </a>
      <div className="sticky top-4 z-10 mx-auto w-full max-w-container px-6 pt-4">
        <SiteNav />
      </div>
      <div id="content" tabIndex={-1} className="outline-none">
        {children}
      </div>
      <div className="mx-auto w-full max-w-container px-6 pb-8">
        <SiteFooter />
      </div>
    </>
  );
}

/** Layout route for the public pages (routes.tsx). New pages start at the top. */
export function SiteLayout() {
  return (
    <SiteChrome>
      <ScrollRestoration />
      <Outlet />
    </SiteChrome>
  );
}
