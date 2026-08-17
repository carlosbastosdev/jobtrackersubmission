# Database

- `migrations/0001_initial_jobs_schema.sql` — Part 4.1 schema: `jobs.jobs`, `jobs.job_photos`, `jobs.outbox_messages`, plus every index and the normalization rationale.
- `queries/search_jobs_cursor_pagination.sql` — Part 4.2's optimized search query, indexing strategy, and cursor-vs-OFFSET rationale.
- This file — Part 4.3's denormalization analysis.

Apply the migration against a fresh database with:

```bash
psql "$JOBTRACKER_CONNECTION_STRING" -f migrations/0001_initial_jobs_schema.sql
```

(`docker-compose up` runs this automatically via Postgres's `docker-entrypoint-initdb.d` — see the root `docker-compose.yml`. The .NET API also applies EF Core migrations on startup in Development, generated from the same model; the raw SQL here is the deliverable the assessment explicitly asks for and a useful independent check that the EF model matches intent.)

## Part 4.3 — Denormalization vs. integration events (~250 words)

I'd denormalize `customer_name` onto `jobs` when the read path is dominated by list/search views that need to *display* the name but never need it to be transactionally fresh to the millisecond — exactly the `/jobs` table in this app. Every job-list request would otherwise join across module boundaries (Jobs → Contacts), which is the kind of coupling a Modular Monolith is supposed to avoid: Contacts' schema becomes something Jobs' query performance depends on, and a slow Contacts query now slows down Jobs. Joining live instead makes sense when the data must never be stale — e.g. showing a customer's *current* billing address on an invoice, where an out-of-date copy is a real (financial, legal) problem, not a cosmetic one.

Once I decide to denormalize, integration events are how the copy stays correct without a synchronous call: Contacts publishes a `CustomerRenamedIntegrationEvent` (its own Open Host Service contract, the same shape as `JobCompletedIntegrationEvent` in this codebase), Jobs' outbox-dispatcher-equivalent consumes it and updates every `jobs.customer_name` for that customer. This is the same mechanism already built for Jobs → Billing, just running the other direction.

The trade-off is eventual consistency: between the rename committing in Contacts and the event being dispatched and applied in Jobs, `jobs.customer_name` is briefly wrong. For a display-only field, that window (typically sub-second, bounded by the outbox poll interval) is an acceptable price for decoupling; the alternative — a synchronous cross-module call on every write, or a distributed transaction — reintroduces exactly the tight coupling and availability coupling this architecture exists to avoid.
