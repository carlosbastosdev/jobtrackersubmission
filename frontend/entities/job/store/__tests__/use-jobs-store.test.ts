import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { filterJobs, selectFilters, selectVisibleJobs, sortJobs, useJobsStore } from '../use-jobs-store';
import type { Job } from '@/entities/job/model/job.types';

function makeJob(overrides: Partial<Job>): Job {
  return {
    id: 'job-1',
    title: 'Roof repair',
    description: 'Fix the north-facing shingles',
    status: 'in_progress',
    street: '1 Main St',
    city: 'Austin',
    state: 'TX',
    zipCode: '78701',
    scheduledDate: '2026-09-01',
    assigneeId: 'crew-1',
    customerId: 'cust-1',
    organizationId: 'org-demo',
    photoCount: 0,
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
    ...overrides,
  };
}

const RESET_STATE = useJobsStore.getInitialState();

beforeEach(() => {
  useJobsStore.setState(RESET_STATE, true);
});

describe('useJobsStore — hydration and selectors', () => {
  it('hydrateJobs populates jobs and pagination', () => {
    const jobs = [makeJob({ id: 'a' }), makeJob({ id: 'b' })];
    act(() => {
      useJobsStore.getState().hydrateJobs(jobs, { page: 1, pageSize: 20, totalCount: 2, cursor: null });
    });

    expect(useJobsStore.getState().jobs).toHaveLength(2);
    expect(useJobsStore.getState().pagination.totalCount).toBe(2);
  });

  it('selectFilters returns the current filters slice', () => {
    act(() => {
      useJobsStore.getState().setFilters({ search: 'roof' });
    });
    expect(selectFilters(useJobsStore.getState()).search).toBe('roof');
  });

  it('selectVisibleJobs filters by status', () => {
    const jobs = [makeJob({ id: 'a', status: 'completed' }), makeJob({ id: 'b', status: 'draft' })];
    act(() => {
      useJobsStore.getState().hydrateJobs(jobs, { page: 1, pageSize: 20, totalCount: 2, cursor: null });
      useJobsStore.getState().setFilters({ statuses: ['completed'] });
    });

    const visible = selectVisibleJobs(useJobsStore.getState());
    expect(visible.map((j) => j.id)).toEqual(['a']);
  });
});

describe('filterJobs (pure function)', () => {
  it('matches on search across title and description', () => {
    const jobs = [makeJob({ id: 'a', title: 'Gutter cleaning' }), makeJob({ id: 'b', title: 'Roof repair' })];
    const filtered = filterJobs(jobs, {
      search: 'roof',
      statuses: [],
      dateFrom: null,
      dateTo: null,
      assigneeId: null,
    });
    expect(filtered.map((j) => j.id)).toEqual(['b']);
  });

  it('filters by date range', () => {
    const jobs = [makeJob({ id: 'a', scheduledDate: '2026-01-01' }), makeJob({ id: 'b', scheduledDate: '2026-06-01' })];
    const filtered = filterJobs(jobs, {
      search: '',
      statuses: [],
      dateFrom: '2026-03-01',
      dateTo: null,
      assigneeId: null,
    });
    expect(filtered.map((j) => j.id)).toEqual(['b']);
  });
});

describe('sortJobs (pure function)', () => {
  it('sorts ascending by the given field without mutating the input array', () => {
    const jobs = [makeJob({ id: 'b', title: 'B job' }), makeJob({ id: 'a', title: 'A job' })];
    const sorted = sortJobs(jobs, { field: 'title', direction: 'asc' });

    expect(sorted.map((j) => j.id)).toEqual(['a', 'b']);
    expect(jobs.map((j) => j.id)).toEqual(['b', 'a']); // original untouched
  });
});

describe('useJobsStore — optimistic updates with rollback', () => {
  it('applies the optimistic status change immediately', async () => {
    act(() => {
      useJobsStore.getState().hydrateJobs([makeJob({ id: 'a', status: 'in_progress' })], {
        page: 1,
        pageSize: 20,
        totalCount: 1,
        cursor: null,
      });
    });

    const commit = vi.fn().mockResolvedValue({ ok: true });
    const resultPromise = useJobsStore.getState().updateJobStatusOptimistic('a', 'completed', commit);

    // The store is updated synchronously, before `commit` resolves.
    expect(useJobsStore.getState().jobs[0].status).toBe('completed');

    await resultPromise;
    expect(commit).toHaveBeenCalledOnce();
    expect(useJobsStore.getState().jobs[0].status).toBe('completed');
  });

  it('rolls back to the previous snapshot when commit fails', async () => {
    act(() => {
      useJobsStore.getState().hydrateJobs([makeJob({ id: 'a', status: 'in_progress' })], {
        page: 1,
        pageSize: 20,
        totalCount: 1,
        cursor: null,
      });
    });

    const commit = vi.fn().mockResolvedValue({ ok: false, error: 'Backend rejected the transition' });
    const result = await useJobsStore.getState().updateJobStatusOptimistic('a', 'completed', commit);

    expect(result.ok).toBe(false);
    expect(useJobsStore.getState().jobs[0].status).toBe('in_progress');
  });
});
