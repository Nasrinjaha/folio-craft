// The route table. Pages are added here as they're built.
import type { RouteObject } from 'react-router';

import HomePage from './pages/home-page';
import NotFoundPage from './pages/not-found-page';

// Dev-only component gallery: `import.meta.env.DEV` is false in production builds, so this route and
// its lazy chunk are removed from the bundle.
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/dev/components',
        lazy: async () => ({ Component: (await import('./pages/dev/components-page')).default }),
      },
    ]
  : [];

export const routes: RouteObject[] = [
  { path: '/', Component: HomePage },
  ...devRoutes,
  { path: '*', Component: NotFoundPage },
];
