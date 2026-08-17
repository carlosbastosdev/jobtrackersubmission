# Design Principles (Part 6.2)

Concrete references to the actual codebase, not textbook definitions — each principle below names the file and the specific decision it drove.

## SOLID

**Single Responsibility.** `CreateJobCommandHandler` only orchestrates (validate → construct aggregate → persist); it has no HTTP knowledge (that's `JobsEndpoints.cs`) and no persistence knowledge beyond calling `IJobRepository`/`IUnitOfWork` (the EF Core details live in `Infrastructure/Persistence/JobRepository.cs`). On the frontend, `use-jobs-page.hook.ts` owns orchestration while `jobs-client.component.tsx` owns only rendering — the "thin shell" rule from Part 2.1(6).

**Open/Closed.** Each module (`Jobs`, `Billing`) registers itself into the composition root via its own `IServiceCollection` extension (`JobsApplicationServiceCollectionExtensions.AddJobsModule()`, `BillingApplicationServiceCollectionExtensions.AddBillingModule()`), called once from `Program.cs`. Adding a third module means writing a new extension method and one line in `Program.cs` — no existing module's code changes. Same pattern on the frontend: `application/di/container.ts`'s lazy getters mean adding a new use case doesn't touch existing ones.

**Liskov Substitution.** `IJobRepository` is implemented by `JobRepository` (Infrastructure) but consumed only through the interface in `Application`; any conforming implementation (e.g. an in-memory fake used in `CreateJobCommandHandlerTests`) is substitutable without changing handler behavior, because the interface's contract (an aggregate previously added/fetched behaves identically regardless of backing store) is honored by both.

**Interface Segregation.** `IJobRepository` exposes exactly what the Jobs module's handlers need (`GetByIdAsync`, `Add`, `Search` — via a `JobSearchCriteria` builder), not a generic `IRepository<T>` grab-bag. `Billing` never sees `IJobRepository` at all — it depends only on `Jobs.IntegrationEvents.JobCompletedIntegrationEvent`, the narrowest possible contract (see Bounded Context / OHS below).

**Dependency Inversion.** `Application` defines `IJobRepository`/`IUnitOfWork`; `Infrastructure` implements them. `Program.cs` is the only place both are referenced together (for DI registration) — this is what `LayerDependencyTests.cs` (NetArchTest) verifies mechanically: a build fails if `Jobs.Application` ever adds a project reference to `Jobs.Infrastructure`.

## GRASP

**Information Expert.** `Job.Complete(signatureUrl)` lives on the aggregate itself, because `Job` is the only object that holds the state (`Status`, `CompletedAt`) needed to decide whether the transition is legal — not a service that pulls the job out, checks a field, and pushes it back.

**Creator.** `Job.Create(...)` is a static factory on the aggregate root, not a separate `JobFactory` class — `Job` has the data needed to construct a valid instance (title, address, customerId) and is responsible for enforcing its own invariants at construction (e.g. non-empty title), matching GRASP's Creator pattern: the class that aggregates/contains/records another class is the one that creates it.

**Controller.** `JobsEndpoints.cs` methods are thin controllers that only translate HTTP → `MediatR.Send(command)` → `Result` → HTTP response (via `ResultHttpExtensions`). They contain zero business logic, which is what keeps them trivially testable-by-inspection and keeps business logic in one place (Application/Domain).

**Low Coupling / High Cohesion.** The Outbox pattern exists specifically for this: without it, `CompleteJobCommandHandler` would need a direct reference to Billing (or a message broker client), coupling Jobs' commit path to Billing's availability. Instead, `Job.Complete()` only raises an in-memory domain event; the interceptor/dispatcher pipeline (Infrastructure-level, not Domain/Application-level) is what turns that into cross-module communication, keeping `Jobs.Application` and `Jobs.Domain` cohesively about jobs and nothing else.

## Idempotency

The outbox dispatcher delivers **at-least-once** (a crash between "publish" and "mark processed" causes redelivery — see `docs/architecture-diagram.md` §4), so `JobCompletedIntegrationEventHandler` in Billing must tolerate being called twice for the same event without creating two invoices. The handler is written to check for an existing `Invoice` with the same source `JobId` before inserting (an idempotency check keyed on the natural business key, rather than a separate dedup table) — so redelivery is a safe no-op, not a duplicate charge.

On the write side, `CreateJobCommand` does not currently carry an explicit client-supplied idempotency key (e.g. for retry-safe "double-click submit" protection) — this is called out in the root README's "what I'd improve given more time" as the next hardening step (a `IdempotencyKey` header + a dedup table keyed on it, checked before the command executes).

## Eventual Consistency

`Job` (jobs schema) and `Invoice` (billing schema) are never consistent in the same instant a job completes — there is a window (bounded by the outbox dispatcher's `Cron.Minutely` interval) where the job is `Completed` but no invoice exists yet. This is an explicit, accepted trade-off: it buys module independence (Billing can be down, slow, or mid-deploy without blocking `CompleteJobCommand`) at the cost of a short delay before the invoice appears. The alternative — a synchronous cross-module call inside the same request/transaction — would give immediate consistency but reintroduce the coupling the module boundary exists to remove (Jobs' completion path would fail if Billing's DB were unreachable, which is nonsensical: completing a job should never fail because of an unrelated subsystem).

## Bounded Context & Open Host Service

`Jobs` and `Billing` are separate Bounded Contexts: each has its own schema, its own DbContext, its own ubiquitous language (a `Job` in the Jobs context is an aggregate with photos and an address; in Billing, the only thing that matters about a completed job is its id and customer). They must never share a DbContext or reach into each other's tables.

The integration is deliberately an **Open Host Service**: `Jobs.IntegrationEvents` is a small, stable, published contract project (just `JobCompletedIntegrationEvent.cs` and the marker interfaces from `SharedKernel.Messaging`) that Billing references — and *only* that project. Billing has no project reference to `Jobs.Domain`, `Jobs.Application`, or `Jobs.Infrastructure`; `tests/JobTracker.ArchitectureTests` would catch it if it ever did. This means Jobs' internal model can change freely (rename a field on `Job`, restructure `JobPhoto`) without breaking Billing, as long as the published event shape is versioned deliberately — the textbook purpose of OHS/Published Language.

## Consequence for the persistence layer

Schema-per-module (`jobs.*` vs `billing.*`, no cross-schema FKs — `database/migrations/0001_initial_jobs_schema.sql`) is the physical enforcement of all of the above: even a bug that accidentally added a project reference would still hit a runtime permissions/foreign-key wall at the database level, because Billing's connection role has no reason to ever query `jobs.*` directly.
