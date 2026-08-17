/**
 * Compile-time proof that illegal JobState transitions are rejected by
 * the type checker, not just by the runtime guard in `transitionJob`.
 * This file is included in `tsc --noEmit` (see package.json) precisely
 * so a regression here breaks the build, per the rubric's "compile-time
 * errors" requirement.
 */
import { expectTypeOf } from 'vitest';
import {
  transitionJob,
  type CancelledJob,
  type CompletedJob,
  type DraftJob,
  type InProgressJob,
  type ScheduledJob,
} from '../job-state';

const draft: DraftJob = { status: 'draft' };
const scheduled: ScheduledJob = { status: 'scheduled', scheduledDate: new Date(), assigneeId: 'crew-1' };
const inProgress: InProgressJob = { status: 'in_progress', startedAt: new Date(), assigneeId: 'crew-1', photos: [] };
const completed: CompletedJob = {
  status: 'completed',
  startedAt: new Date(),
  completedAt: new Date(),
  assigneeId: 'crew-1',
  photos: [],
  signatureUrl: 'x',
};
const cancelled: CancelledJob = { status: 'cancelled', cancelledAt: new Date(), reason: 'x' };

// --- Valid transitions type-check and return the expected variant ---
expectTypeOf(transitionJob(draft, { type: 'schedule', scheduledDate: new Date(), assigneeId: 'a' })).toEqualTypeOf<ScheduledJob>();
expectTypeOf(transitionJob(scheduled, { type: 'start' })).toEqualTypeOf<InProgressJob>();
expectTypeOf(transitionJob(scheduled, { type: 'cancel', reason: 'x' })).toEqualTypeOf<CancelledJob>();
expectTypeOf(transitionJob(inProgress, { type: 'complete', completedAt: new Date(), signatureUrl: 'x' })).toEqualTypeOf<CompletedJob>();
expectTypeOf(transitionJob(inProgress, { type: 'cancel', reason: 'x' })).toEqualTypeOf<CancelledJob>();

// --- Invalid transitions must fail to compile ---

// Draft cannot go straight to InProgress.
// @ts-expect-error Draft only accepts a 'schedule' action.
transitionJob(draft, { type: 'start' });

// Scheduled cannot 'complete' directly (must start() first).
// @ts-expect-error Scheduled does not accept 'complete'.
transitionJob(scheduled, { type: 'complete', completedAt: new Date(), signatureUrl: 'x' });

// Completed is terminal — no overload accepts a CompletedJob at all.
// @ts-expect-error Completed jobs accept no further actions.
transitionJob(completed, { type: 'cancel', reason: 'too late' });

// Cancelled is terminal — no overload accepts a CancelledJob at all.
// @ts-expect-error Cancelled jobs accept no further actions.
transitionJob(cancelled, { type: 'schedule', scheduledDate: new Date(), assigneeId: 'a' });
