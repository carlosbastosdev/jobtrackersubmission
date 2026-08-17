'use server';

import { revalidatePath } from 'next/cache';
import { container } from '@/application/di/container';
import { DEMO_ORGANIZATION_ID } from '@/shared/config/tenant';
import type { Result } from '@/shared/lib/result/result';

export interface CreateJobActionInput {
  readonly title: string;
  readonly description: string;
  readonly street: string;
  readonly city: string;
  readonly state: string;
  readonly zipCode: string;
  readonly customerId: string;
  readonly scheduledDate: string;
  readonly assigneeId: string;
}

/**
 * Part 2.1(7) — Server Action, used ONLY for the create-job mutation.
 * Reads (the initial `/jobs` list) go through `SearchJobsUseCase` inside
 * the Server Component instead — see `app/jobs/page.tsx`.
 *
 * `organizationId` would normally come from the authenticated session
 * (middleware/JWT claim); it's hardcoded here since auth is explicitly
 * out of scope for this assessment (see README "Assumptions").
 */
export async function createJobAction(input: CreateJobActionInput): Promise<Result<{ id: string }, string>> {
  const organizationId = DEMO_ORGANIZATION_ID;

  const result = await container.createJobUseCase.execute({
    organizationId,
    title: input.title,
    description: input.description,
    street: input.street,
    city: input.city,
    state: input.state,
    zipCode: input.zipCode,
    customerId: input.customerId,
    scheduledDate: input.scheduledDate || undefined,
    assigneeId: input.assigneeId || undefined,
  });

  if (result.ok) {
    revalidatePath('/jobs');
  }

  return result;
}
