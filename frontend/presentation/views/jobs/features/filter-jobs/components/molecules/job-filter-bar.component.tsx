'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { JobFilters, JobStatus } from '@/entities/job/model/job.types';

/**
 * Part 2.3(2) — Compound Component pattern:
 *
 *   <FilterBar filters={filters} onChange={setFilters}>
 *     <FilterBar.Search />
 *     <FilterBar.Status />
 *     <FilterBar.DateRange />
 *   </FilterBar>
 *
 * `FilterBar` owns nothing — it's a Context provider. Each child reads
 * `{ filters, onChange }` from context, so every sub-field is also a
 * Part 2.3(1) Controlled Component: the *parent* (`FilterBar`, itself
 * controlled by `use-filter-jobs.hook.ts`) owns the `filters` value; each
 * child only receives `value` + calls `onChange`, never touching its own
 * local state.
 */

interface FilterBarContextValue {
  readonly filters: JobFilters;
  readonly onChange: (patch: Partial<JobFilters>) => void;
}

const FilterBarContext = createContext<FilterBarContextValue | null>(null);

function useFilterBarContext(componentName: string): FilterBarContextValue {
  const ctx = useContext(FilterBarContext);
  if (!ctx) {
    throw new Error(`<FilterBar.${componentName} /> must be rendered inside <FilterBar>.`);
  }
  return ctx;
}

interface FilterBarRootProps {
  readonly filters: JobFilters;
  readonly onChange: (patch: Partial<JobFilters>) => void;
  readonly children: ReactNode;
}

function FilterBarRoot({ filters, onChange, children }: FilterBarRootProps) {
  return (
    <FilterBarContext.Provider value={{ filters, onChange }}>
      <div
        data-testid="job-filter-bar"
        className="flex flex-wrap items-end gap-4 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
      >
        {children}
      </div>
    </FilterBarContext.Provider>
  );
}

const STATUS_OPTIONS: JobStatus[] = ['draft', 'scheduled', 'in_progress', 'completed', 'cancelled'];

function Status() {
  const { filters, onChange } = useFilterBarContext('Status');
  return (
    <label className="flex flex-col gap-1 text-sm text-slate-600 dark:text-slate-300">
      Status
      <select
        data-testid="filter-status"
        multiple
        value={filters.statuses}
        onChange={(event) =>
          onChange({ statuses: Array.from(event.target.selectedOptions, (option) => option.value as JobStatus) })
        }
        className="min-w-[10rem] rounded border border-slate-300 px-2 py-1"
      >
        {STATUS_OPTIONS.map((status) => (
          <option key={status} value={status}>
            {status.replace('_', ' ')}
          </option>
        ))}
      </select>
    </label>
  );
}

function DateRange() {
  const { filters, onChange } = useFilterBarContext('DateRange');
  return (
    <div className="flex gap-2">
      <label className="flex flex-col gap-1 text-sm text-slate-600 dark:text-slate-300">
        From
        <input
          type="date"
          data-testid="filter-date-from"
          value={filters.dateFrom ?? ''}
          onChange={(event) => onChange({ dateFrom: event.target.value ? event.target.value : null })}
          className="rounded border border-slate-300 px-2 py-1"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm text-slate-600 dark:text-slate-300">
        To
        <input
          type="date"
          data-testid="filter-date-to"
          value={filters.dateTo ?? ''}
          onChange={(event) => onChange({ dateTo: event.target.value ? event.target.value : null })}
          className="rounded border border-slate-300 px-2 py-1"
        />
      </label>
    </div>
  );
}

function Search() {
  const { filters, onChange } = useFilterBarContext('Search');
  return (
    <label className="flex min-w-[14rem] flex-1 flex-col gap-1 text-sm text-slate-600 dark:text-slate-300">
      Search
      <input
        type="search"
        data-testid="filter-search"
        value={filters.search}
        onChange={(event) => onChange({ search: event.target.value })}
        placeholder="Search title or description"
        className="rounded border border-slate-300 px-2 py-1"
      />
    </label>
  );
}

export const FilterBar = Object.assign(FilterBarRoot, { Status, DateRange, Search });
