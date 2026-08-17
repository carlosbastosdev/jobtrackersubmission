/**
 * Part 1.3 — Discriminated union modelling the Job state machine, mirrored
 * from the `Job` aggregate on the .NET side (backend/src/Modules/Jobs/...).
 *
 * `transitionJob` uses overloads keyed on `(current.status, action.type)`
 * so illegal transitions (e.g. Draft -> InProgress, or acting on a
 * Completed job) fail to *compile*, not just fail at runtime.
 */

export interface DraftJob {
  readonly status: 'draft';
  readonly notes?: string;
}

export interface ScheduledJob {
  readonly status: 'scheduled';
  readonly scheduledDate: Date;
  readonly assigneeId: string;
}

export interface InProgressJob {
  readonly status: 'in_progress';
  readonly startedAt: Date;
  readonly assigneeId: string;
  readonly photos: string[];
}

export interface CompletedJob {
  readonly status: 'completed';
  readonly startedAt: Date;
  readonly completedAt: Date;
  readonly assigneeId: string;
  readonly photos: string[];
  readonly signatureUrl: string;
}

export interface CancelledJob {
  readonly status: 'cancelled';
  readonly cancelledAt: Date;
  readonly reason: string;
}

export type JobState = DraftJob | ScheduledJob | InProgressJob | CompletedJob | CancelledJob;

export interface ScheduleAction {
  readonly type: 'schedule';
  readonly scheduledDate: Date;
  readonly assigneeId: string;
}

export interface StartAction {
  readonly type: 'start';
}

export interface CompleteAction {
  readonly type: 'complete';
  readonly completedAt: Date;
  readonly signatureUrl: string;
}

export interface CancelAction {
  readonly type: 'cancel';
  readonly reason: string;
}

export type JobAction = ScheduleAction | StartAction | CompleteAction | CancelAction;

export class InvalidJobTransitionError extends Error {
  constructor(fromStatus: JobState['status'], actionType: JobAction['type']) {
    super(`Cannot apply action "${actionType}" to a job in status "${fromStatus}".`);
    this.name = 'InvalidJobTransitionError';
  }
}

// Overload signatures encode the legal transition table:
//   Draft      -> Scheduled            (schedule)
//   Scheduled  -> InProgress | Cancelled (start | cancel)
//   InProgress -> Completed  | Cancelled (complete | cancel)
//   Completed / Cancelled are terminal — deliberately no overload accepts them.
export function transitionJob(current: DraftJob, action: ScheduleAction): ScheduledJob;
export function transitionJob(current: ScheduledJob, action: StartAction): InProgressJob;
export function transitionJob(current: ScheduledJob, action: CancelAction): CancelledJob;
export function transitionJob(current: InProgressJob, action: CompleteAction): CompletedJob;
export function transitionJob(current: InProgressJob, action: CancelAction): CancelledJob;
export function transitionJob(current: JobState, action: JobAction): JobState {
  switch (current.status) {
    case 'draft':
      if (action.type === 'schedule') {
        return { status: 'scheduled', scheduledDate: action.scheduledDate, assigneeId: action.assigneeId };
      }
      break;
    case 'scheduled':
      if (action.type === 'start') {
        return { status: 'in_progress', startedAt: new Date(), assigneeId: current.assigneeId, photos: [] };
      }
      if (action.type === 'cancel') {
        return { status: 'cancelled', cancelledAt: new Date(), reason: action.reason };
      }
      break;
    case 'in_progress':
      if (action.type === 'complete') {
        return {
          status: 'completed',
          startedAt: current.startedAt,
          completedAt: action.completedAt,
          assigneeId: current.assigneeId,
          photos: current.photos,
          signatureUrl: action.signatureUrl,
        };
      }
      if (action.type === 'cancel') {
        return { status: 'cancelled', cancelledAt: new Date(), reason: action.reason };
      }
      break;
    case 'completed':
    case 'cancelled':
      break;
  }
  throw new InvalidJobTransitionError(current.status, action.type);
}

/** Exhaustive over every member of `JobState` via the `never` trick. */
export function getJobSummary(state: JobState): string {
  switch (state.status) {
    case 'draft':
      return state.notes ? `Draft — ${state.notes}` : 'Draft (no notes yet)';
    case 'scheduled':
      return `Scheduled for ${state.scheduledDate.toLocaleDateString()}, assigned to ${state.assigneeId}`;
    case 'in_progress':
      return `In progress since ${state.startedAt.toLocaleString()} — ${state.photos.length} photo(s) captured`;
    case 'completed':
      return `Completed ${state.completedAt.toLocaleDateString()} by ${state.assigneeId}, signed off`;
    case 'cancelled':
      return `Cancelled — ${state.reason}`;
    default:
      return assertNever(state);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled JobState variant: ${JSON.stringify(value)}`);
}
