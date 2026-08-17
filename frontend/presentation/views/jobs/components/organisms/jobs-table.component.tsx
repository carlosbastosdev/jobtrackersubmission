'use client';

import { JobStatusBadge } from '../atoms/job-status-badge.component';
import { Button } from '@/shared/ui/atoms/button.component';
import type { Job, SortConfig } from '@/entities/job/model/job.types';

interface JobsTableProps {
  readonly jobs: Job[];
  readonly selectedJobIds: string[];
  readonly sortConfig: SortConfig | null;
  readonly onToggleSelect: (jobId: string) => void;
  readonly onSort: (field: keyof Job) => void;
  readonly onCompleteRequested: (jobId: string) => void;
}

const COLUMNS: Array<{ field: keyof Job; label: string }> = [
  { field: 'title', label: 'Title' },
  { field: 'status', label: 'Status' },
  { field: 'scheduledDate', label: 'Scheduled' },
  { field: 'photoCount', label: 'Photos' },
];

/** Purely presentational — every value and handler is a prop. Part 2.1(6) thin shell. */
export function JobsTable({ jobs, selectedJobIds, sortConfig, onToggleSelect, onSort, onCompleteRequested }: JobsTableProps) {
  return jobs.length === 0 ? (
    <p data-testid="jobs-empty-state" className="p-8 text-center text-sm text-slate-500">
      No jobs match the current filters.
    </p>
  ) : (
    <table data-testid="jobs-table" className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-slate-200 text-left text-slate-500">
          <th className="w-8 py-2" />
          {COLUMNS.map((column) => (
            <th key={column.field} className="cursor-pointer select-none py-2 pr-4" onClick={() => onSort(column.field)}>
              {column.label}
              {sortConfig?.field === column.field ? (sortConfig.direction === 'asc' ? ' ▲' : ' ▼') : ''}
            </th>
          ))}
          <th className="py-2 text-right">Actions</th>
        </tr>
      </thead>
      <tbody>
        {jobs.map((job) => (
          <tr key={job.id} data-testid="job-row" data-job-id={job.id} className="border-b border-slate-100">
            <td className="py-2">
              <input
                type="checkbox"
                data-testid="job-row-select"
                checked={selectedJobIds.includes(job.id)}
                onChange={() => onToggleSelect(job.id)}
                aria-label={`Select ${job.title}`}
              />
            </td>
            <td className="py-2 pr-4 font-medium" data-testid="job-row-title">
              {job.title}
            </td>
            <td className="py-2 pr-4">
              <JobStatusBadge status={job.status} />
            </td>
            <td className="py-2 pr-4">{job.scheduledDate ? new Date(job.scheduledDate).toLocaleDateString() : '—'}</td>
            <td className="py-2 pr-4">{job.photoCount}</td>
            <td className="py-2 text-right">
              {job.status === 'in_progress' ? (
                <Button
                  variant="secondary"
                  data-testid="job-row-complete"
                  onClick={() => onCompleteRequested(job.id)}
                >
                  Complete
                </Button>
              ) : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
