'use client';

import { useEffect } from 'react';
import { Button } from '@/shared/ui/atoms/button.component';

interface JobsErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

/** Part 2.1(3) — error boundary for the `/jobs` route segment, with retry. */
export default function JobsError({ error, reset }: JobsErrorProps) {
  useEffect(() => {
    console.error('[app/jobs] route error:', error);
  }, [error]);

  return (
    <main className="mx-auto max-w-6xl p-6">
      <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
        <h1 className="mb-2 text-lg font-semibold text-red-700">Couldn&apos;t load jobs</h1>
        <p className="mb-4 text-sm text-red-600">{error.message || 'An unexpected error occurred.'}</p>
        <Button variant="danger" data-testid="jobs-error-retry" onClick={reset}>
          Try again
        </Button>
      </div>
    </main>
  );
}
