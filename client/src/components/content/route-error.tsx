import { ErrorState } from './error-state';

/**
 * Route-level ErrorBoundary (docs/errors-and-validation.md#error-handling-on-the-client): a render
 * error shows this fallback instead of a blank page. The error itself is not shown to visitors.
 */
export function RouteError() {
  return (
    <main className="mx-auto w-full max-w-container px-6 py-section">
      <title>Something went wrong</title>
      <ErrorState
        size="page"
        title="Something went wrong"
        message="This page hit an unexpected problem. Reloading usually fixes it."
        onRetry={() => window.location.reload()}
      />
    </main>
  );
}
