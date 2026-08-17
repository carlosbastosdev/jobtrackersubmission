import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Part 5.3 — Page Object Model for `/jobs`. Every locator is keyed off a
 * `data-testid` (never text/CSS selectors), so the test survives copy and
 * style changes. See the corresponding `data-testid` attributes in
 * presentation/views/jobs/**.
 */
export class JobsPage {
  readonly page: Page;

  readonly openCreateJobButton: Locator;
  readonly createJobModal: Locator;
  readonly createJobForm: Locator;
  readonly createJobSubmit: Locator;
  readonly filterBar: Locator;
  readonly filterSearchInput: Locator;
  readonly filterStatusSelect: Locator;
  readonly jobsTable: Locator;
  readonly jobsEmptyState: Locator;
  readonly completeJobModal: Locator;
  readonly completeJobSignatureInput: Locator;
  readonly completeJobConfirmButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.openCreateJobButton = page.getByTestId('open-create-job');
    this.createJobModal = page.getByTestId('create-job-modal');
    this.createJobForm = page.getByTestId('create-job-form');
    this.createJobSubmit = page.getByTestId('create-job-submit');
    this.filterBar = page.getByTestId('job-filter-bar');
    this.filterSearchInput = page.getByTestId('filter-search');
    this.filterStatusSelect = page.getByTestId('filter-status');
    this.jobsTable = page.getByTestId('jobs-table');
    this.jobsEmptyState = page.getByTestId('jobs-empty-state');
    this.completeJobModal = page.getByTestId('complete-job-modal');
    this.completeJobSignatureInput = page.getByTestId('complete-job-signature');
    this.completeJobConfirmButton = page.getByTestId('complete-job-confirm');
  }

  async goto() {
    await this.page.goto('/jobs');
    // Wait out the Suspense fallback (Part 2.1.1) before interacting.
    await expect(this.page.getByTestId('jobs-loading-skeleton')).toHaveCount(0, { timeout: 15_000 });
  }

  async createJob(input: {
    title: string;
    description?: string;
    street: string;
    city: string;
    state: string;
    zipCode: string;
    customerId: string;
  }) {
    await this.openCreateJobButton.click();
    await expect(this.createJobModal).toBeVisible();

    await this.page.getByTestId('create-job-title').fill(input.title);
    if (input.description) {
      await this.page.getByTestId('create-job-description').fill(input.description);
    }
    await this.page.getByTestId('create-job-street').fill(input.street);
    await this.page.getByTestId('create-job-city').fill(input.city);
    await this.page.getByTestId('create-job-state').fill(input.state);
    await this.page.getByTestId('create-job-zipCode').fill(input.zipCode);
    await this.page.getByTestId('create-job-customerId').fill(input.customerId);

    await this.createJobSubmit.click();
    await expect(this.createJobModal).toHaveCount(0);
  }

  rowForTitle(title: string): Locator {
    return this.jobsTable.getByTestId('job-row').filter({ has: this.page.getByTestId('job-row-title').getByText(title, { exact: true }) });
  }

  async filterByStatus(status: string) {
    await this.filterStatusSelect.selectOption(status);
  }

  async completeJob(row: Locator, signatureUrl: string) {
    await row.getByTestId('job-row-complete').click();
    await expect(this.completeJobModal).toBeVisible();
    await this.completeJobSignatureInput.fill(signatureUrl);
    await this.completeJobConfirmButton.click();
    await expect(this.completeJobModal).toHaveCount(0);
  }

  statusBadgeFor(row: Locator): Locator {
    return row.getByTestId('job-status-badge');
  }
}
