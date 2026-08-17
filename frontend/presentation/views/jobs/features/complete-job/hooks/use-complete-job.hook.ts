'use client';

import { useCallback, useState } from 'react';
import { useJobsStore } from '@/entities/job/store/use-jobs-store';
import { completeJobAction } from '../actions/complete-job.action';

export interface UseCompleteJobResult {
  readonly openJobId: string | null;
  readonly isSubmitting: boolean;
  readonly error: string | null;
  readonly open: (jobId: string) => void;
  readonly close: () => void;
  readonly confirm: (signatureUrl: string) => Promise<void>;
}

/**
 * Owns the "which job is being completed" flow, including the Part 2.2(4)
 * optimistic update + rollback (delegated to the store) around the
 * Server Action.
 */
export function useCompleteJob(): UseCompleteJobResult {
  const [openJobId, setOpenJobId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const updateJobStatusOptimistic = useJobsStore((state) => state.updateJobStatusOptimistic);

  const open = useCallback((jobId: string) => {
    setOpenJobId(jobId);
    setError(null);
  }, []);

  const close = useCallback(() => {
    setOpenJobId(null);
    setError(null);
  }, []);

  const confirm = useCallback(
    async (signatureUrl: string) => {
      if (!openJobId) return;
      setIsSubmitting(true);
      const jobId = openJobId;
      const result = await updateJobStatusOptimistic(jobId, 'completed', () =>
        completeJobAction({ jobId, signatureUrl }),
      );
      setIsSubmitting(false);

      if (result.ok) {
        setOpenJobId(null);
      } else {
        setError(result.error ?? 'Failed to complete job.');
      }
    },
    [openJobId, updateJobStatusOptimistic],
  );

  return { openJobId, isSubmitting, error, open, close, confirm };
}
