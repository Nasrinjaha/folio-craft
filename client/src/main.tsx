import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';

import './index.css';
import App from './App.tsx';

// Dev-only component gallery at /dev/components. `import.meta.env.DEV` is false in production
// builds, so this branch and the page's chunk are removed from the bundle.
const DevComponentsPage = import.meta.env.DEV
  ? lazy(() => import('./pages/dev/components-page.tsx'))
  : null;

const showDevComponents =
  DevComponentsPage !== null && window.location.pathname === '/dev/components';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showDevComponents && DevComponentsPage ? (
      <Suspense fallback={null}>
        <DevComponentsPage />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
