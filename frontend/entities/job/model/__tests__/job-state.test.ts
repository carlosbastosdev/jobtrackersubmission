import { describe, expect, it } from 'vitest';
import {
  getJobSummary,
  InvalidJobTransitionError,
  transitionJob,
  type CancelledJob,
  type CompletedJob,
  type DraftJob,
  type InProgressJob,
  type ScheduledJob,
} from '../job-state';

describe('transitionJob — valid transitions', () => {
  it('Draft -> Scheduled via schedule', () => {
    const draft: DraftJob = { status: 'draft', notes: 'Call before arriving' };
    const scheduled = transitionJob(draft, {
      type: 'schedule',
      scheduledDate: new Date('2026-09-01'),
      assigneeId: 'crew-1',
    });

    expect(scheduled).toEqual({
      status: 'scheduled',
      scheduledDate: new Date('2026-09-01'),
      assigneeId: 'crew-1',
    });
  });

  it('Scheduled -> InProgress via start', () => {
    const scheduled: ScheduledJob = {
      status: 'scheduled',
      scheduledDate: new Date('2026-09-01'),
      assigneeId: 'crew-1',
    };
    const inProgress = transitionJob(scheduled, { type: 'start' });

    expect(inProgress.status).toBe('in_progress');
    expect(inProgress.assigneeId).toBe('crew-1');
    expect(inProgress.photos).toEqual([]);
  });

  it('Scheduled -> Cancelled via cancel', () => {
    const scheduled: ScheduledJob = {
      status: 'scheduled',
      scheduledDate: new Date('2026-09-01'),
      assigneeId: 'crew-1',
    };
    const cancelled = transitionJob(scheduled, { type: 'cancel', reason: 'Customer rescheduled' });

    expect(cancelled.status).toBe('cancelled');
    expect((cancelled as CancelledJob).reason).toBe('Customer rescheduled');
  });

  it('InProgress -> Completed via complete', () => {
    const inProgress: InProgressJob = {
      status: 'in_progress',
      startedAt: new Date('2026-09-01T08:00:00Z'),
      assigneeId: 'crew-1',
      photos: ['https://cdn/1.jpg'],
    };
    const completed = transitionJob(inProgress, {
      type: 'complete',
      completedAt: new Date('2026-09-01T12:00:00Z'),
      signatureUrl: 'https://cdn/sig.png',
    });

    expect(completed).toMatchObject({
      status: 'completed',
      startedAt: inProgress.startedAt,
      assigneeId: 'crew-1',
      photos: ['https://cdn/1.jpg'],
      signatureUrl: 'https://cdn/sig.png',
    } satisfies Partial<CompletedJob>);
  });

  it('InProgress -> Cancelled via cancel', () => {
    const inProgress: InProgressJob = {
      status: 'in_progress',
      startedAt: new Date(),
      assigneeId: 'crew-1',
      photos: [],
    };
    const cancelled = transitionJob(inProgress, { type: 'cancel', reason: 'Unsafe conditions' });
    expect(cancelled.status).toBe('cancelled');
  });
});

describe('transitionJob — invalid transitions throw at runtime', () => {
  // These would be *compile-time* errors if written literally against the
  // overloaded signatures (see job-state.type-test.ts). Here we go through
  // the untyped JobState/JobAction union to exercise the runtime guard that
  // backs the overloads, e.g. for data coming from an untyped source.
  it('throws InvalidJobTransitionError for Draft + start', () => {
    const draft: DraftJob = { status: 'draft' };
    expect(() => transitionJob(draft as never, { type: 'start' } as never)).toThrow(InvalidJobTransitionError);
  });

  it('throws InvalidJobTransitionError when acting on a terminal Completed job', () => {
    const completed: CompletedJob = {
      status: 'completed',
      startedAt: new Date(),
      completedAt: new Date(),
      assigneeId: 'crew-1',
      photos: [],
      signatureUrl: 'https://cdn/sig.png',
    };
    expect(() => transitionJob(completed as never, { type: 'start' } as never)).toThrow(InvalidJobTransitionError);
  });

  it('throws InvalidJobTransitionError when acting on a terminal Cancelled job', () => {
    const cancelled: CancelledJob = { status: 'cancelled', cancelledAt: new Date(), reason: 'n/a' };
    expect(() =>
      transitionJob(cancelled as never, { type: 'schedule', scheduledDate: new Date(), assigneeId: 'x' } as never),
    ).toThrow(InvalidJobTransitionError);
  });
});

describe('getJobSummary — exhaustive over all JobState variants', () => {
  it('summarizes a Draft job', () => {
    expect(getJobSummary({ status: 'draft', notes: 'Bring extra shingles' })).toContain('Bring extra shingles');
  });

  it('summarizes a Scheduled job', () => {
    const summary = getJobSummary({
      status: 'scheduled',
      scheduledDate: new Date('2026-09-01'),
      assigneeId: 'crew-1',
    });
    expect(summary).toContain('crew-1');
  });

  it('summarizes an InProgress job', () => {
    const summary = getJobSummary({
      status: 'in_progress',
      startedAt: new Date(),
      assigneeId: 'crew-1',
      photos: ['a', 'b'],
    });
    expect(summary).toContain('2 photo');
  });

  it('summarizes a Completed job', () => {
    const summary = getJobSummary({
      status: 'completed',
      startedAt: new Date(),
      completedAt: new Date(),
      assigneeId: 'crew-1',
      photos: [],
      signatureUrl: 'x',
    });
    expect(summary).toContain('Completed');
  });

  it('summarizes a Cancelled job', () => {
    const summary = getJobSummary({ status: 'cancelled', cancelledAt: new Date(), reason: 'Weather' });
    expect(summary).toContain('Weather');
  });
});
