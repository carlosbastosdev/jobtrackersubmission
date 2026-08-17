'use client';

import { Button } from '@/shared/ui/atoms/button.component';
import { useCreateJob, type CreateJobField } from '../../hooks/use-create-job.hook';

interface CreateJobModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onCreated: (jobId: string) => void;
}

const FIELDS: Array<{ field: CreateJobField; label: string; type: string; required: boolean }> = [
  { field: 'title', label: 'Title', type: 'text', required: true },
  { field: 'description', label: 'Description', type: 'text', required: false },
  { field: 'street', label: 'Street', type: 'text', required: true },
  { field: 'city', label: 'City', type: 'text', required: true },
  { field: 'state', label: 'State', type: 'text', required: true },
  { field: 'zipCode', label: 'ZIP code', type: 'text', required: true },
  { field: 'customerId', label: 'Customer ID', type: 'text', required: true },
  { field: 'scheduledDate', label: 'Scheduled date', type: 'date', required: false },
  { field: 'assigneeId', label: 'Assignee ID', type: 'text', required: false },
];

/**
 * Part 2.1(6) — thin shell: every field's value/handler comes from
 * `useCreateJob`; this component only renders markup.
 */
export function CreateJobModal({ open, onClose, onCreated }: CreateJobModalProps) {
  const { state, setField, submit, reset } = useCreateJob((jobId) => {
    onCreated(jobId);
    onClose();
  });

  // Ternary for conditional rendering (Part 2.3.6), not `&&`.
  return open ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-job-title"
      data-testid="create-job-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <form
        data-testid="create-job-form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-6 shadow-xl dark:bg-slate-900"
      >
        <h2 id="create-job-title" className="mb-4 text-lg font-semibold">
          Create job
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FIELDS.map(({ field, label, type, required }) => (
            <label key={field} className="flex flex-col gap-1 text-sm">
              {label}
              {required ? <span className="text-red-500"> *</span> : null}
              <input
                data-testid={`create-job-${field}`}
                type={type}
                required={required}
                value={state.values[field]}
                onChange={(event) => setField(field, event.target.value)}
                className="rounded border border-slate-300 px-2 py-1"
              />
              {state.errors[field] ? (
                <span role="alert" className="text-xs text-red-600">
                  {state.errors[field]}
                </span>
              ) : null}
            </label>
          ))}
        </div>

        {state.submitError ? (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {state.submitError}
          </p>
        ) : null}

        <div className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button type="submit" data-testid="create-job-submit" disabled={state.status === 'submitting'}>
            {state.status === 'submitting' ? 'Creating…' : 'Create job'}
          </Button>
        </div>
      </form>
    </div>
  ) : null;
}
