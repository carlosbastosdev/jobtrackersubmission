/**
 * Hardcoded demo tenant — auth/session-derived organization resolution is
 * out of scope for this assessment (see README "Assumptions"). Must match
 * `JobsDbSeeder.DemoOrganizationId` on the backend
 * (backend/src/Modules/Jobs/Infrastructure/Persistence/JobsDbSeeder.cs)
 * since the API validates `X-Organization-Id` as a GUID.
 */
export const DEMO_ORGANIZATION_ID = '00000000-0000-0000-0000-0000000000aa';
