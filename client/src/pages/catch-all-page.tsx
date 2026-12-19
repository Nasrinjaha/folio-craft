import { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation } from 'react-router';

import { SiteChrome } from '@/components/layout/site-layout';
import { couldBeAdminSegment, matchAdminSegment } from '@/lib/admin-gate';

import NotFoundPage from './not-found-page';

// The admin area is its own chunk: it is only downloaded once the path has matched (docs/admin.md).
const AdminApp = lazy(() => import('@/admin/admin-app'));

/** Not found keeps the site's nav and footer; the admin app never gets them. */
function PublicNotFound() {
  return (
    <SiteChrome>
      <NotFoundPage />
    </SiteChrome>
  );
}

interface GateResult {
  segment: string;
  base: string | null;
}

/**
 * Every path no public route matches. The secret admin path loads the admin app; anything else is
 * "Page not found".
 */
export default function CatchAllPage() {
  const { pathname } = useLocation();
  const segment = pathname.split('/')[1] ?? '';
  const candidate = couldBeAdminSegment(segment);
  const [result, setResult] = useState<GateResult | null>(null);

  // Hash once per first segment, not on every navigation inside the admin area.
  useEffect(() => {
    if (!candidate) return;
    let cancelled = false;
    void matchAdminSegment(segment).then((base) => {
      if (!cancelled) setResult({ segment, base });
    });
    return () => {
      cancelled = true;
    };
  }, [candidate, segment]);

  if (!candidate) return <PublicNotFound />;
  // Still checking: render nothing for the moment it takes.
  if (result?.segment !== segment) return null;
  if (result.base === null) return <PublicNotFound />;

  return (
    <Suspense fallback={<div className="min-h-dvh bg-ink-50" />}>
      <AdminApp basePath={result.base} />
    </Suspense>
  );
}
