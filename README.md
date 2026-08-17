# JobTracker — Senior Fullstack Take-Home Submission

A field-service job tracker: Next.js 15 (App Router, TypeScript) frontend over a .NET 10 modular monolith (DDD/CQRS) with PostgreSQL.

This document covers setup, the decisions behind the architecture, every deliberate deviation from the brief (and why), what's verified vs. not, and a self-assessed score against the rubric. Deeper write-ups live under `docs/`:

- [`docs/architecture-diagram.md`](docs/architecture-diagram.md) — Part 6.1, component/layer diagrams
- [`docs/design-principles.md`](docs/design-principles.md) — Part 6.2, SOLID/GRASP/idempotency/eventual consistency/bounded contexts, with file references
- [`docs/gof-patterns.md`](docs/gof-patterns.md) — Part 6.3, GoF pattern table
- [`backend/database/README.md`](backend/database/README.md) — Part 4.3, schema/indexing/normalization analysis

## Quick start

### Option A — Docker Compose (recommended, one command)

```bash
docker compose up --build
```

- Frontend: http://localhost:3000 (redirects to `/jobs`)
- API: http://localhost:5080 (OpenAPI at `/openapi/v1.json` in Development)
- Hangfire dashboard (outbox job): http://localhost:5080/hangfire
- Postgres: `localhost:5432` (`jobtracker`/`jobtracker`/`jobtracker`)

The Postgres container applies `backend/database/migrations/0001_initial_jobs_schema.sql` on first boot (via `/docker-entrypoint-initdb.d`), and the API seeds demo data on startup in Development (`JobsDbSeeder`) — including one `InProgress` job so the Complete flow has something to act on immediately.

> **Not end-to-end verified.** This compose stack was authored in a sandbox with no NuGet registry access, so the `api` image was never actually built there (see "Sandbox constraints" below). `docker compose config` was used to check syntax; both Dockerfiles follow standard multi-stage conventions. GitHub Actions CI (`.github/workflows/ci.yml`) builds and tests the .NET solution directly (not via Docker) on every push, which is where real compiler feedback exists for most of the backend.

### Option B — run each side natively

**Backend** (needs .NET 10 SDK and a local Postgres — or `docker compose up postgres` for just the DB):

```bash
cd backend
dotnet restore JobTracker.slnx
dotnet build JobTracker.slnx
dotnet run --project src/Api/JobTracker.Api.csproj
```

Apply `database/migrations/0001_initial_jobs_schema.sql` against your Postgres instance first if you're not using the Docker Postgres image (which applies it automatically).

**Frontend**:

```bash
cd frontend
npm install
npm run dev
```

Set `BACKEND_URL` (defaults to `http://localhost:5080`) if the API isn't on the default port — see `frontend/shared/lib/http/backend-client.ts`.

### Running tests

```bash
# Frontend
cd frontend
npm run lint
npm run typecheck
npm test              # Vitest — unit + type-level tests
npm run test:e2e      # Playwright — needs the full stack running (see playwright.config.ts)

# Backend
cd backend
dotnet test JobTracker.slnx
```

## Repository layout

```
frontend/    Next.js 15 App Router, TypeScript strict, FSD + atomic design
backend/     .NET 10 modular monolith (SharedKernel, Modules/{Jobs,Billing}, Api)
docs/        Part 6 system-design write-ups
docker-compose.yml, frontend/Dockerfile, backend/Dockerfile   bonus: one-command stack
.github/workflows/ci.yml                                       bonus: lint/test/build CI
```

Within `frontend/`, layers run: `app/` (Server Components, routing) → `presentation/views/**` (FSD: organisms → features → hooks, thin shells only) → `application/` (use cases, ports/adapters, DI container) → `entities/` (domain model + Zustand store) → `shared/` (kernel types, UI atoms, lib). Within `backend/`, each module is `Domain` → `Application` (CQRS/MediatR) → `Infrastructure` (EF Core/Npgsql), composed in `Api`. Full diagrams in `docs/architecture-diagram.md`.

## Architectural decisions & trade-offs

**Server Components for the initial jobs list, Zustand for interactivity after hydration.** The list is tenant-scoped, server-renderable data with no need for client interactivity on first paint. Fetching it in `app/jobs/page.tsx` avoids a client waterfall; Zustand only owns what genuinely needs client state afterward (filters, selection, optimistic create/complete). See `docs/architecture-diagram.md` §2.

**Result types instead of exceptions for expected failures**, on both sides (`Result<T>`/`Error` in `SharedKernel.Results`, mirrored by `frontend/shared/lib/result/result.ts`). Validation failures, not-found, and domain-invariant violations are values, not control flow — exceptions are reserved for genuinely unexpected failures. This keeps `ResultHttpExtensions`/UI error rendering centralized instead of scattered `try/catch`.

**Transactional outbox + Hangfire polling instead of a message broker** for the Jobs → Billing integration. A single-process modular monolith doesn't need RabbitMQ/Kafka to get at-least-once, ordered-per-aggregate delivery — an EF Core `SaveChangesInterceptor` writing to an `outbox_messages` table in the same transaction as the domain change, plus a recurring dispatcher job, gives the same guarantee with one less moving part. Documented trade-off: this only works because Jobs and Billing share a process and a deploy unit; splitting them into separate services would mean swapping the dispatcher's publish step for a broker client, not a full redesign (see `docs/architecture-diagram.md` §4).

**Schema-per-module, not database-per-module.** `jobs.*` and `billing.*` schemas in one Postgres instance, no cross-schema foreign keys. Full physical isolation (database-per-module) was judged overkill for two modules in a 12-hour box, but the schema boundary + "Billing only depends on `Jobs.IntegrationEvents`" rule (enforced by `NetArchTest` in `LayerDependencyTests.cs`) gives the same modularity guarantee that matters for the assessment: modules can't silently reach into each other's data.

**Cursor/keyset pagination for job search, not `OFFSET`.** `database/queries/search_jobs_cursor_pagination.sql` — stays O(log n) per page under the GIN/B-tree indexes regardless of how deep the user pages, where `OFFSET n` degrades linearly. Trade-off: no "jump to page 7" UI, which the assessment's UI doesn't ask for anyway.

**TypeScript function-overload state machine** (`entities/job/model/job-state.ts`) instead of a runtime-only state library. Illegal transitions (e.g. completing a `Draft` job) are caught by the compiler at the call site, not just by a runtime guard — chosen specifically to demonstrate the Part 1.3 "advanced types" requirement in a way that's actually load-bearing, not decorative.

## Assumptions

- **No authentication.** Out of scope per the assessment's 12-hour framing. Multi-tenancy is real (`X-Organization-Id` header, enforced in every query/command), but the tenant id is a fixed demo constant (`frontend/shared/config/tenant.ts`'s `DEMO_ORGANIZATION_ID`, matching `JobsDbSeeder.DemoOrganizationId`) rather than derived from a session. A real deployment swaps this constant for session-derived tenant resolution without touching the rest of the tenancy plumbing.
- **CQRS surface is intentionally narrow.** The domain model supports the full state machine (`Draft → Scheduled → InProgress → Completed`/`Cancelled`), but only `CreateJob`, `CompleteJob`, and `SearchJobs`/`GetJobById` are wired at the Application/API/UI layers, matching exactly what Part 3.2 specifies. `JobsDbSeeder` seeds one `InProgress` job directly through the domain model (bypassing HTTP) specifically so the Complete flow and its E2E test have a real target without an out-of-scope "Start job" feature. This is a deliberate scope boundary, not a missed feature — see `e2e/jobs.spec.ts`'s header comment for the full rationale.
- **No `customerName` field on `Job`.** The assessment's schema/DTO spec for this module doesn't include a Contacts/Customers module, so the frontend doesn't render a customer name — only `customerId`. Denormalization trade-offs (should Jobs cache a customer name for read performance?) are discussed analytically in `backend/database/README.md` rather than implemented, since adding the field would mean inventing an out-of-scope module.
- **Jest → Vitest.** The assessment mentions Jest as an example; Vitest was used instead (native ESM, faster, first-class Vite/Next 15 integration, Jest-compatible API so the substitution is low-risk). Called out explicitly since the brief names Jest specifically.

## .NET 9 → .NET 10 substitution

The assessment specifies .NET 9. .NET 9 is out of standard support as of the date this was built, and the sandbox's package manager only had SDK images for .NET 8 and .NET 10 available (`apt-get install dotnet-sdk-9.0` 404'd; `dotnet-sdk-8.0` also failed until a package-list refresh, after which `dotnet-sdk-10.0` installed cleanly). .NET 10 was chosen over 8 to stay current rather than downgrade the requirement. Practical effect: `TargetFramework` is `net10.0` everywhere, and `dotnet new sln` in the .NET 10 SDK defaults to the new XML `.slnx` format, so this repo has `JobTracker.slnx` instead of `.sln` — functionally equivalent, opened the same way by `dotnet`/Rider/VS.

## Sandbox constraints & verification status

The environment this repository was authored in allowlists outbound network access to a small set of registries: the npm registry, jsr.io, pypi.org, files.pythonhosted.org, index.crates.io, and proxy.golang.org. **NuGet (`api.nuget.org` and all mirrors) is not on that list and every request to it failed.** This is a hard constraint of the authoring sandbox, not of the assessment or the code itself — it does not apply to GitHub Actions runners, which is why CI (not the sandbox) is the real build/test verification for most of the backend.

What this meant in practice, project by project:

| Project | Local `dotnet build`/`test` | Why |
|---|---|---|
| `SharedKernel` | ✅ Verified, 0 warnings/errors | Zero NuGet dependencies (BCL only) |
| `Modules/Jobs/Domain` | ✅ Verified, 0 warnings/errors | Zero NuGet dependencies |
| `Modules/Jobs/IntegrationEvents` | ✅ Verified, 0 warnings/errors | Zero NuGet dependencies |
| `Modules/Jobs/Application` | ❌ Not locally buildable | Needs MediatR, FluentValidation |
| `Modules/Jobs/Infrastructure` | ❌ Not locally buildable | Needs EF Core, Npgsql, Hangfire |
| `Modules/Billing` | ❌ Not locally buildable | Needs `Microsoft.Extensions.DependencyInjection.Abstractions` |
| `Api` | ❌ Not locally buildable | Needs all of the above plus ASP.NET Core packages |
| `tests/*` (xUnit/Moq/FluentAssertions/NetArchTest) | ❌ Not locally buildable | Needs NuGet test packages; two of three `dotnet new xunit` scaffolds also failed mid-restore and were completed by hand |

Everything in the "not locally buildable" rows was written carefully against known-correct API shapes (from training knowledge, cross-checked against itself for consistency — e.g. constructor signatures matched between where a type is defined and where it's consumed) but has **not** received compiler feedback in this environment. `.github/workflows/ci.yml`'s `backend-ci` job runs `dotnet restore`/`build`/`test` against the full solution on GitHub's runners, which do have NuGet access — that workflow is the actual first compilation of most of this backend, and is the honest way to state its verification status rather than claiming untested code is confirmed working.

The frontend has no such gap: npm's registry was reachable throughout, so `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` were all run and passing locally during development, in addition to running in CI.

Google Fonts (`next/font/google`) also required network access this sandbox didn't have (`fonts.googleapis.com` isn't allowlisted); `app/layout.tsx` uses a system font stack instead of `Geist`/`Geist Mono`. Purely cosmetic, called out for completeness.

## Self-assessed rubric score

Scored against the assessment's stated 100 + 10 bonus points, from the implementer's perspective — a sincere self-assessment, not a claim of a perfect run. Reviewer judgment on rigor/quality within each section will differ from this.

| Section | Points available | Self-assessed | Notes |
|---|---|---|---|
| 1. TypeScript Mastery | 20 | ~18 | All four constructs implemented with tests (`shared/kernel/types/*`, `entities/job/model/job-state.ts`); minor risk is subjective "excellent vs. good" grading on the conditional/mapped type depth |
| 2. Next.js Architecture | 20 | ~17 | Full App Router conventions, Suspense, Server Actions, FSD structure, all 5 React patterns present; not verified against a live backend end-to-end in this sandbox (frontend build/tests pass, but the full create→list→complete flow was never exercised against a running API here) |
| 3. .NET Modular Monolith + DDD | 20 | ~15 | Design is complete and self-consistent (aggregate, CQRS, outbox, OHS boundary); the deduction reflects that most of it is compiler-unverified locally (see table above) — genuine risk of a small mismatched signature or namespace slipping through until CI runs |
| 4. PostgreSQL | 15 | ~13 | Schema, GIN/tsvector search index, cursor pagination, and the normalization write-up are all present; not executed against a live database in this sandbox |
| 5. Testing | 15 | ~11 | Frontend tests (Vitest) actually ran and passed; backend xUnit/NetArchTest tests are written but compiler-unverified locally, and E2E was written but never executed (needs the full Docker stack) |
| 6. System Design & Principles | 10 | ~9 | This document + `docs/*` cover SOLID/GRASP/idempotency/eventual consistency/bounded contexts/OHS/GoF with concrete file references, not textbook restatements |
| **Subtotal** | **100** | **~83** | |
| Bonus: Docker Compose + CI | +3 | ~2 | Both written to convention; compose stack config-validated but not run end-to-end here; CI workflow correct by inspection but its own first real run happens on push |
| Bonus: OpenTelemetry / rate limiting / a11y audit / perf optimization | +7 | 0 | Explicitly out of scope per the scoping decision made before starting (see initial clarifying questions) |
| **Total** | **110** | **~85** | |

## What I'd improve given more time

- Actually run the Docker Compose stack and the Playwright E2E suite end-to-end (blocked by sandbox constraints here, not by design) — this is the single highest-value next step, since it would convert most of the "written but unverified" backend rows above into confirmed-working.
- Add a client-supplied idempotency key to `CreateJobCommand` (double-submit protection) — noted as a gap in `docs/design-principles.md`'s Idempotency section.
- Integration tests for the API layer (`WebApplicationFactory` + Testcontainers-backed Postgres) — the current test pyramid covers domain/handler unit tests and architecture tests, but nothing exercises `JobsEndpoints.cs` against a real HTTP pipeline.
- Real auth (even a minimal JWT-based scheme) instead of the fixed demo tenant, plus deriving `X-Organization-Id` from the authenticated principal server-side instead of a shared frontend constant.
- The declined bonus items — OpenTelemetry tracing across the outbox → Billing hop (would make the eventual-consistency window observable), API rate limiting, and an accessibility pass on the modals/forms.
