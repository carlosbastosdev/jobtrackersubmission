import { describe, expect, it } from 'vitest';
import { QueryBuilder } from '../types/query-builder';
import type { Job } from '@/entities/job/model/job.types';

describe('QueryBuilder<Job>', () => {
  it('builds a parameterized SELECT with WHERE, ORDER BY and LIMIT', () => {
    const { query, params } = new QueryBuilder<Job>('jobs')
      .select('id', 'title', 'status')
      .where('status', 'eq', 'completed')
      .orderBy('title', 'asc')
      .limit(10)
      .build();

    expect(query).toBe('SELECT id, title, status FROM jobs WHERE status = $1 ORDER BY title ASC LIMIT $2');
    expect(params).toEqual(['completed', 10]);
  });

  it('supports multiple WHERE clauses ANDed together', () => {
    const { query, params } = new QueryBuilder<Job>('jobs')
      .select('id', 'organizationId', 'status')
      .where('organizationId', 'eq', 'org-1')
      .where('status', 'neq', 'cancelled')
      .build();

    expect(query).toBe('SELECT id, organizationId, status FROM jobs WHERE organizationId = $1 AND status <> $2');
    expect(params).toEqual(['org-1', 'cancelled']);
  });

  it('defaults to SELECT * when no fields are selected', () => {
    const { query } = new QueryBuilder<Job>('jobs').build();
    expect(query).toBe('SELECT * FROM jobs');
  });

  it('is immutable — each chained call returns a new builder', () => {
    const base = new QueryBuilder<Job>('jobs').select('id', 'status');
    const withWhere = base.where('status', 'eq', 'draft');

    expect(base.build().query).toBe('SELECT id, status FROM jobs');
    expect(withWhere.build().query).toBe('SELECT id, status FROM jobs WHERE status = $1');
  });
});
