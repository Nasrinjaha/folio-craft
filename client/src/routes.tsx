// The route table. Pages are added here as they're built.
import type { RouteObject } from 'react-router';

import { RouteError } from './components/content/route-error';
import { SiteLayout } from './components/layout/site-layout';
import CatchAllPage from './pages/catch-all-page';
import HomePage from './pages/home-page';

// Dev-only component gallery: `import.meta.env.DEV` is false in production builds, so this route and
// its lazy chunk are removed from the bundle.
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/dev/components',
        ErrorBoundary: RouteError,
        lazy: async () => ({ Component: (await import('./pages/dev/components-page')).default }),
      },
    ]
  : [];

export const routes: RouteObject[] = [
  // Public pages share the nav and footer (components/layout/site-layout.tsx).
  {
    Component: SiteLayout,
    ErrorBoundary: RouteError,
    children: [
      { path: '/', Component: HomePage, ErrorBoundary: RouteError },
      {
        path: '/blog',
        ErrorBoundary: RouteError,
        lazy: async () => ({ Component: (await import('./pages/blog-page')).default }),
      },
      {
        path: '/about',
        ErrorBoundary: RouteError,
        lazy: async () => ({ Component: (await import('./pages/about-page')).default }),
      },
      {
        path: '/posts/:slug',
        ErrorBoundary: RouteError,
        lazy: async () => ({ Component: (await import('./pages/post-page')).default }),
      },
    ],
  },
  ...devRoutes,
  // Outside the layout, so the admin area never gets the public chrome. Unknown paths, and the
  // secret admin path (lazy admin chunk; see pages/catch-all-page.tsx, which wraps Not found).
  { path: '*', Component: CatchAllPage, ErrorBoundary: RouteError },
];
