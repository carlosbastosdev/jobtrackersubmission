'use server';

import { revalidatePath } from 'next/cache';
import { container } from '@/application/di/container';
import { DEMO_ORGANIZATION_ID } from '@/shared/config/tenant';
import type { Result } from '@/shared/lib/result/result';

export interface CompleteJobActionInput {
  readonly jobId: string;
  readonly signatureUrl: string;
}

/** Server Action — the only sanctioned way to mutate a job's status to Completed. */
export async function completeJobAction(input: CompleteJobActionInput): Promise<Result<void, string>> {
  const organizationId = DEMO_ORGANIZATION_ID;

  const result = await container.completeJobUseCase.execute({
    organizationId,
    jobId: input.jobId,
    signatureUrl: input.signatureUrl,
  });

  if (result.ok) {
    revalidatePath('/jobs');
  }

  return result;
}
