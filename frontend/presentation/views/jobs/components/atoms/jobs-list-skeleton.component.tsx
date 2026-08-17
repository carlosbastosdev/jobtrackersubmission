import { Skeleton } from '@/shared/ui/atoms/skeleton.component';

const SKELETON_ROW_IDS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6'];

/** Route-level and Suspense-level skeleton for the jobs list (Part 2.1.1/2). */
export function JobsListSkeleton() {
  return (
    <div data-testid="jobs-loading-skeleton" className="flex flex-col gap-3">
      <div className="flex justify-between">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-9 w-28" />
      </div>
      <Skeleton className="h-16 w-full" />
      <div className="flex flex-col gap-2 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
        {SKELETON_ROW_IDS.map((id) => (
          <Skeleton key={id} className="h-8 w-full" />
        ))}
      </div>
    </div>
  );
}
