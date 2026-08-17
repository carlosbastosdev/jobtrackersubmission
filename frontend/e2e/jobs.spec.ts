import { expect, test } from '@playwright/test';
import { JobsPage } from './pages/jobs-page';

/**
 * Part 5.3 — E2E happy path: create a job, see it in the table, filter by
 * status, complete a job, verify the status flips to "Completed".
 *
 * Note on step 5 ("Completes the job"): completing a job requires it to be
 * InProgress (Job.Complete's invariant — see JobTests.cs), and this
 * assessment's CQRS surface intentionally exposes only Create/Complete/
 * Search (Part 3.2) — there's no Start-job command to move a freshly
 * created Draft job into InProgress from the UI. So this test creates a
 * job to exercise the create+list+filter flow (steps 2-4), and separately
 * completes the InProgress job that `JobsDbSeeder` seeds for exactly this
 * purpose (step 5-6) — see README "Assumptions" for the full rationale.
 */
test.describe('Jobs', () => {
  test('create a job, filter the list, and complete an in-progress job', async ({ page }) => {
    const jobsPage = new JobsPage(page);
    const jobTitle = `E2E roof inspection ${Date.now()}`;

    await jobsPage.goto();

    // 2-3. Create a new job via the modal.
    await jobsPage.createJob({
      title: jobTitle,
      description: 'Created by the Playwright E2E suite.',
      street: '100 Congress Ave',
      city: 'Austin',
      state: 'TX',
      zipCode: '78701',
      customerId: '00000000-0000-0000-0000-0000000000bb',
    });

    // 3. Verify the job appears in the table (new jobs default to Draft).
    await jobsPage.filterByStatus('draft');
    const createdRow = jobsPage.rowForTitle(jobTitle);
    await expect(createdRow).toBeVisible();
    await expect(jobsPage.statusBadgeFor(createdRow)).toHaveText(/draft/i);

    // 4. Filter by a different status and confirm the created job drops out.
    await jobsPage.filterByStatus('completed');
    await expect(jobsPage.rowForTitle(jobTitle)).toHaveCount(0);

    // 5. Complete the seeded InProgress job.
    await jobsPage.filterByStatus('in_progress');
    const inProgressRow = jobsPage.jobsTable.getByTestId('job-row').first();
    await expect(inProgressRow).toBeVisible();
    const completingTitle = await inProgressRow.getByTestId('job-row-title').innerText();

    await jobsPage.completeJob(inProgressRow, 'https://example.com/signatures/e2e.png');

    // 6. Verify the status changes to Completed.
    await jobsPage.filterByStatus('completed');
    const completedRow = jobsPage.rowForTitle(completingTitle);
    await expect(completedRow).toBeVisible();
    await expect(jobsPage.statusBadgeFor(completedRow)).toHaveText(/completed/i);
  });

  test('shows an empty state when no jobs match the filters', async ({ page }) => {
    const jobsPage = new JobsPage(page);
    await jobsPage.goto();

    await jobsPage.filterSearchInput.fill(`no-such-job-${Date.now()}`);
    await expect(jobsPage.jobsEmptyState).toBeVisible();
  });
});
