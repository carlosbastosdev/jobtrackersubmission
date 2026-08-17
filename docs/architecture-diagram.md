# Architecture Diagram (Part 6.1)

This document is the system-level view of JobTracker: how the Next.js frontend, the .NET modular monolith, the async outbox pipeline, and PostgreSQL fit together, plus the cross-cutting concerns that run through all of them.

## 1. High-level component diagram

```
                                   ┌───────────────────────────────────────────┐
                                   │                 Browser                    │
                                   │   React 19 Client Components + Zustand     │
                                   └───────────────────┬─────────────────────────┘
                                                        │ HTTPS (fetch)
                                                        ▼
┌───────────────────────────────────────────────────────────────────────────────────┐
│                          Next.js 15 (App Router) — frontend/                       │
│                                                                                     │
│  app/jobs/page.tsx (Server Component)          Server Actions                      │
│  ├─ Suspense boundary → JobsData()              (application/actions/*.ts)         │
│  │    calls container.searchJobsUseCase              │                             │
│  │    (application/di/container.ts)                  │ createJobAction /            │
│  │                                                    │ completeJobAction           │
│  ▼                                                    ▼                             │
│  presentation/views/jobs/  (FSD: organisms → features → hooks)                     │
│  ├─ JobsClient (thin shell) → useJobsPage() → Zustand store (entities/job/store)   │
│  ├─ features/{filter-jobs, create-job, complete-job}                               │
│  └─ shared/ui atoms (Button, Skeleton), shared/lib/result, shared/lib/http          │
│                                                                                     │
│  application/adapters/http-jobs-repository.ts                                      │
│      → sends X-Organization-Id header, hits .NET API over HTTP                     │
└───────────────────────────────────────┬───────────────────────────────────────────┘
                                          │ HTTP/JSON  (X-Organization-Id: <tenant guid>)
                                          ▼
┌───────────────────────────────────────────────────────────────────────────────────┐
│                        .NET 10 Modular Monolith — backend/src/Api                  │
│                                                                                     │
│  Program.cs (composition root)                                                     │
│  ├─ Endpoints/JobsEndpoints.cs  (Minimal APIs)                                     │
│  ├─ Common/TenantResolution.cs  → resolves OrganizationId from header              │
│  ├─ Common/ResultHttpExtensions.cs → maps Result<T> to ProblemDetails/2xx          │
│  └─ Hangfire dashboard + recurring job registration (OutboxDispatcher)             │
└───────┬───────────────────────────────────────────────────────┬───────────────────┘
        │ MediatR.Send(command/query)                            │
        ▼                                                        │
┌──────────────────────────────────────┐                         │
│  Modules/Jobs/Application             │                         │
│  ├─ Commands: CreateJob, CompleteJob  │                         │
│  ├─ Queries:  SearchJobs, GetJobById  │                         │
│  ├─ FluentValidation validators       │                         │
│  └─ Result<T> — no exceptions for     │                         │
│     expected failures                 │                         │
└───────┬────────────────────────────────┘                       │
        │ IJobRepository, IUnitOfWork                             │
        ▼                                                        │
┌──────────────────────────────────────┐                         │
│  Modules/Jobs/Domain                  │                         │
│  ├─ Aggregates/Job.cs (root)          │                         │
│  ├─ ValueObjects/Address.cs           │                         │
│  ├─ Entities/JobPhoto.cs              │                         │
│  ├─ Events/Job*DomainEvent.cs         │                         │
│  └─ Enums/JobStatus.cs (state machine)│                         │
└───────┬────────────────────────────────┘                       │
        │ implements                                              │
        ▼                                                        │
┌──────────────────────────────────────┐                         │
│  Modules/Jobs/Infrastructure          │                         │
│  ├─ Persistence/JobsDbContext         │  schema: jobs            │
│  │   (EF Core 9 + Npgsql, snake_case) │                         │
│  ├─ Persistence/JobRepository.cs      │                         │
│  ├─ Outbox/InsertOutboxMessages       │                         │
│  │   Interceptor (SaveChanges hook)   │                         │
│  ├─ Outbox/OutboxDispatcher.cs        │──── Hangfire recurring ──┘
│  │   (publishes IIntegrationEvent)    │      job (Cron.Minutely)
│  └─ JobsDbSeeder.cs (demo data)       │
└───────┬────────────────────────────────┘
        │ IIntegrationEventHandler<JobCompletedIntegrationEvent>
        ▼
┌──────────────────────────────────────┐
│  Modules/Jobs/IntegrationEvents       │  ← Open Host Service contract:
│  (JobCompletedIntegrationEvent.cs)    │    the ONLY thing Billing may
└───────┬────────────────────────────────┘    reference from Jobs.
        │
        ▼
┌──────────────────────────────────────┐
│  Modules/Billing                      │  schema: billing
│  ├─ Application/EventHandlers/        │
│  │   JobCompletedIntegrationEventHandler
│  │   → creates a draft Invoice        │
│  └─ Infrastructure/BillingDbContext   │
└──────────────────────────────────────┘

                       ┌─────────────────────────────────────────┐
                       │           PostgreSQL 16                  │
                       │  schema "jobs"    (jobs, job_photos,     │
                       │                     outbox_messages)      │
                       │  schema "billing" (invoices)              │
                       │  — schema-per-module isolation; each      │
                       │    module's DbContext only sees its own  │
                       │    schema (Part 4 requirement)            │
                       └─────────────────────────────────────────┘
```

## 2. Frontend layering (Next.js App Router)

```
Server Component (app/jobs/page.tsx)
   │  reads via container.searchJobsUseCase (Application layer, server-only)
   │  streams HTML; Suspense → loading.tsx skeleton while awaiting
   ▼
Client Component boundary ('use client' — presentation/views/jobs/**)
   │  hydrates initialJobs/initialPagination into Zustand (entities/job/store)
   ▼
Zustand store (client-side cache + optimistic updates)
   │  selectors (selectVisibleJobs, selectPagination, ...) — memoized, no
   │  recomputation unless the relevant slice changes
   ▼
Feature hooks (filter-jobs, create-job, complete-job)
   │  create/complete call Server Actions → revalidatePath('/jobs') →
   │  router.refresh() re-runs the Server Component → new props flow back
   │  down into the `useEffect` hydration sync in use-jobs-page.hook.ts
   ▼
Presentation components (organisms/atoms) — receive only props/callbacks,
own no business logic (Part 2.1 "thin shell" requirement).
```

Why Server Components for the initial read: the jobs list is tenant-scoped, cacheable per-request data with no need for client interactivity on first paint — fetching it server-side avoids a client-side network waterfall and keeps the `X-Organization-Id` resolution (from cookies, in a real deployment) off the client entirely. Client state (Zustand) exists only for what needs to be interactive after hydration: filters, selection, optimistic create/complete.

## 3. Backend layering (Modular Monolith, Clean Architecture per module)

```
Api            → composition root, HTTP concerns only (routing, DI wiring,
                  ProblemDetails mapping, Hangfire dashboard). Depends on
                  every module's Application layer, nothing lower.
   │
Application    → CQRS handlers (MediatR), FluentValidation, Result<T>.
                  Orchestrates the domain; contains no EF Core/HTTP types.
   │
Domain         → Aggregates, Value Objects, domain events. Zero external
                  dependencies (verified: SharedKernel + Jobs.Domain build
                  standalone with no NuGet packages beyond the BCL).
   │
Infrastructure → EF Core DbContext, repositories, outbox interceptor,
                  Hangfire job registration, DB seeder. Implements the
                  interfaces Domain/Application define (Dependency
                  Inversion — Application never references Infrastructure).
```

`tests/JobTracker.ArchitectureTests` enforces this with NetArchTest rules (`LayerDependencyTests.cs`): Domain must not depend on Application/Infrastructure/Api; Application must not depend on Infrastructure or Api.

Each module (`Jobs`, `Billing`) repeats this stack independently and is registered into the composition root via its own `IServiceCollection` extension (`JobsApplicationServiceCollectionExtensions`, etc.) — a new module plugs in without touching another module's code (Open/Closed).

## 4. Async pipeline: Outbox → Hangfire → Billing

The Jobs module must never call Billing synchronously (that would collapse the module boundary and couple availability). Instead:

1. `Job.Complete()` raises `JobCompletedDomainEvent` (in-process, same transaction).
2. `InsertOutboxMessagesInterceptor` (an EF Core `SaveChangesInterceptor`) intercepts the same `SaveChanges` call that persists the `Job` row, serializes the corresponding `JobCompletedIntegrationEvent` to JSON, and inserts it into `jobs.outbox_messages` — **in the same DB transaction** as the job update. This is the transactional-outbox guarantee: the state change and the "I need to tell someone about this" record either both commit or both roll back. There is never a window where the job is Completed but no event was recorded, or vice versa.
3. A Hangfire recurring job (`OutboxDispatcher`, `Cron.Minutely`) polls `outbox_messages` for unprocessed rows, publishes each as an in-process `IIntegrationEvent` via MediatR's publish, and marks it processed on success. Delivery is **at-least-once**: if the process crashes after publishing but before marking processed, the row is redelivered next tick — so handlers must be idempotent (see `docs/design-principles.md` §3).
4. `Billing.Application.EventHandlers.JobCompletedIntegrationEventHandler` implements `IIntegrationEventHandler<JobCompletedIntegrationEvent>` and creates a draft `Invoice` row in the `billing` schema.

This is deliberately *not* RabbitMQ/a message broker — for a single-process modular monolith, the outbox + in-process dispatch gives the same delivery guarantees without an extra moving part. The README calls out how this would change (swap `OutboxDispatcher`'s publish step for a broker client) if Jobs and Billing were ever split into separate deployables.

## 5. Database: schema-per-module isolation

- `jobs` schema owns `jobs`, `job_photos`, `outbox_messages` — only `JobsDbContext` (Infrastructure/Jobs) may touch it.
- `billing` schema owns `invoices` — only `BillingDbContext` may touch it.
- No foreign keys cross the schema boundary. Billing stores the originating `JobId` as a plain `Guid` value, not a DB-level FK to `jobs.jobs` — the two modules are coupled only through the integration event contract, never through the schema. This is the physical enforcement of the Bounded Context boundary described in `docs/design-principles.md`.
- Search uses a generated `tsvector` column + GIN index (`database/migrations/0001_initial_jobs_schema.sql`); listing uses keyset/cursor pagination, not `OFFSET` (`database/queries/search_jobs_cursor_pagination.sql`), to stay O(1) per page instead of degrading on deep pages.

## 6. Cross-cutting concerns

- **Multi-tenancy**: every request carries `X-Organization-Id`; `Common/TenantResolution.cs` resolves it once per request and every query/command is scoped by `OrganizationId` (see `Job.OrganizationId`, enforced in `JobRepository` — no query can accidentally return another tenant's rows). The frontend keeps this in `shared/config/tenant.ts` (`DEMO_ORGANIZATION_ID`) for the demo; a real deployment would derive it from the authenticated session instead of a constant.
- **Authentication**: intentionally out of scope for the 12-hour box per the assessment brief — simplified to a fixed demo tenant header rather than building auth. This is documented as an explicit simplification in the root README, not an oversight.
- **Error handling**: Application layer never throws for expected failures (validation, not-found, invariant violations) — it returns `Result<T>`/`Error`, which `ResultHttpExtensions` maps to the correct HTTP status + `ProblemDetails` body. Exceptions are reserved for truly unexpected failures, which bubble up to ASP.NET Core's default exception handling. Frontend mirrors this with its own `Result` type (`shared/lib/result/result.ts`) so a failed Server Action never throws across the server/client boundary — it returns a typed failure the UI renders.
- **Observability**: not implemented (declined bonus, per scope decision) — noted in README as a "what I'd add" item, not silently skipped.
