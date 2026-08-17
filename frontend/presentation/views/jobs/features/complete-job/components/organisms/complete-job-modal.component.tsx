'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/button.component';
import type { Job } from '@/entities/job/model/job.types';

interface CompleteJobModalProps {
  readonly job: Job | null;
  readonly isSubmitting: boolean;
  readonly error: string | null;
  readonly onConfirm: (signatureUrl: string) => void;
  readonly onClose: () => void;
}

/** Thin shell — all flow state (open job, submitting, error) lives in `useCompleteJob`. */
export function CompleteJobModal({ job, isSubmitting, error, onConfirm, onClose }: CompleteJobModalProps) {
  const [signatureUrl, setSignatureUrl] = useState('');

  return job ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-job-title"
      data-testid="complete-job-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-slate-900">
        <h2 id="complete-job-title" className="mb-2 text-lg font-semibold">
          Complete &ldquo;{job.title}&rdquo;
        </h2>
        <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
          Capture the customer&apos;s signature to mark this job as completed. An invoice and customer notification
          will be generated automatically.
        </p>

        <label className="flex flex-col gap-1 text-sm">
          Signature URL
          <input
            data-testid="complete-job-signature"
            value={signatureUrl}
            onChange={(event) => setSignatureUrl(event.target.value)}
            placeholder="https://…"
            className="rounded border border-slate-300 px-2 py-1"
          />
        </label>

        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            data-testid="complete-job-confirm"
            disabled={isSubmitting || signatureUrl.trim().length === 0}
            onClick={() => onConfirm(signatureUrl)}
          >
            {isSubmitting ? 'Completing…' : 'Mark as completed'}
          </Button>
        </div>
      </div>
    </div>
  ) : null;
}
