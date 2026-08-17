-- =============================================================================
-- JobTracker — Jobs module schema (Part 4.1)
--
-- This is the hand-authored equivalent of what `dotnet ef migrations add
-- InitialJobsSchema` would generate from the EF Core model in
-- backend/src/Modules/Jobs/Infrastructure/Persistence/Configurations/.
-- Column names and types match that model 1:1 (snake_case via
-- EFCore.NamingConventions, owned-type columns flattened onto `jobs`).
--
-- Apply with: psql "$JOBTRACKER_CONNECTION_STRING" -f 0001_initial_jobs_schema.sql
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS jobs;

-- -----------------------------------------------------------------------------
-- jobs.jobs — the Job aggregate root. `street`..`longitude` are the owned
-- Address value object, mapped onto this same table (no separate addresses
-- table — an Address has no identity or lifecycle independent of its Job).
-- -----------------------------------------------------------------------------
CREATE TABLE jobs.jobs (
    id                  uuid            NOT NULL PRIMARY KEY,
    organization_id     uuid            NOT NULL,               -- tenant
    customer_id         uuid            NOT NULL,
    assignee_id         uuid            NULL,

    title               varchar(200)    NOT NULL,
    description         varchar(2000)   NOT NULL DEFAULT '',
    status              varchar(20)     NOT NULL,                -- enum-as-string: Draft|Scheduled|InProgress|Completed|Cancelled

    -- Address (owned value object)
    street              varchar(200)    NOT NULL,
    city                varchar(100)    NOT NULL,
    state               varchar(2)      NOT NULL,
    zip_code            varchar(10)     NOT NULL,
    latitude            double precision NULL,
    longitude           double precision NULL,

    scheduled_date      timestamptz     NULL,
    started_at_utc      timestamptz     NULL,
    completed_at_utc    timestamptz     NULL,
    signature_url       varchar(2048)   NULL,

    created_at_utc      timestamptz     NOT NULL DEFAULT now(),
    updated_at_utc      timestamptz     NOT NULL DEFAULT now(),

    CONSTRAINT ck_jobs_status CHECK (status IN ('Draft', 'Scheduled', 'InProgress', 'Completed', 'Cancelled')),
    CONSTRAINT ck_jobs_zip_code CHECK (zip_code ~ '^\d{5}(-\d{4})?$'),
    CONSTRAINT ck_jobs_latitude CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
    CONSTRAINT ck_jobs_longitude CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
);

COMMENT ON TABLE jobs.jobs IS 'Job aggregate root. One row per job; Address is stored inline as an owned value object.';
COMMENT ON COLUMN jobs.jobs.organization_id IS 'Tenant discriminator — every query in this system MUST filter on this column.';

-- -----------------------------------------------------------------------------
-- jobs.job_photos — child entity, only ever written through the Job
-- aggregate (see JobPhoto.cs: internal constructor). ON DELETE CASCADE
-- because a photo has no meaning once its Job is gone.
-- -----------------------------------------------------------------------------
CREATE TABLE jobs.job_photos (
    id              uuid            NOT NULL PRIMARY KEY,
    job_id          uuid            NOT NULL REFERENCES jobs.jobs (id) ON DELETE CASCADE,
    url             varchar(2048)   NOT NULL,
    captured_at     timestamptz     NOT NULL,
    caption         varchar(500)    NULL
);

-- -----------------------------------------------------------------------------
-- jobs.outbox_messages — transactional outbox (Part 3.3/3.4). Written in
-- the SAME transaction as the Job row that raised the domain event
-- (InsertOutboxMessagesInterceptor), polled by a Hangfire recurring job
-- (OutboxDispatcher) that dispatches to IIntegrationEventHandler<T>
-- implementations (e.g. the Billing module).
-- -----------------------------------------------------------------------------
CREATE TABLE jobs.outbox_messages (
    id                  uuid            NOT NULL PRIMARY KEY,
    type                varchar(500)    NOT NULL,       -- assembly-qualified CLR type name of the serialized integration event
    content             jsonb           NOT NULL,        -- the serialized integration event payload
    occurred_on_utc     timestamptz     NOT NULL,
    processed_on_utc    timestamptz     NULL,            -- NULL = still pending dispatch
    error               varchar(2000)   NULL             -- last dispatch error, if any (message stays unprocessed for retry)
);

-- =============================================================================
-- Indexes (Part 4.1.4)
-- =============================================================================

-- Multi-tenant queries: virtually every read filters by organization_id first.
CREATE INDEX ix_jobs_organization_id ON jobs.jobs (organization_id);

-- Status-based filtering, scoped per tenant — composite so Postgres can
-- satisfy "jobs for org X with status IN (...)" from the index alone.
CREATE INDEX ix_jobs_organization_id_status ON jobs.jobs (organization_id, status);

-- Date-range queries (e.g. "jobs scheduled this week").
CREATE INDEX ix_jobs_scheduled_date ON jobs.jobs (scheduled_date);

-- Composite index that also supports the cursor-pagination predicate in
-- Part 4.2 (ORDER BY created_at_utc DESC, id DESC + keyset WHERE clause).
CREATE INDEX ix_jobs_created_at_utc_id ON jobs.jobs (created_at_utc DESC, id DESC);

-- Full-text search on title + description. A generated column keeps the
-- tsvector precomputed (no per-query cost) and the GIN index makes ILIKE-
-- style search on large tables actually scale.
ALTER TABLE jobs.jobs
    ADD COLUMN search_vector tsvector
    GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(description, '')), 'B')
    ) STORED;

CREATE INDEX ix_jobs_search_vector ON jobs.jobs USING GIN (search_vector);

CREATE INDEX ix_job_photos_job_id ON jobs.job_photos (job_id);

-- Outbox dispatcher's hot path: "give me the oldest unprocessed messages".
-- Partial index — only pending rows need to be indexed; processed rows
-- (the overwhelming majority over time) are excluded, keeping the index
-- small and the dispatcher's poll query fast indefinitely.
CREATE INDEX ix_outbox_messages_pending ON jobs.outbox_messages (occurred_on_utc)
    WHERE processed_on_utc IS NULL;

-- =============================================================================
-- Part 4.1(5) — Normalization vs denormalization
-- =============================================================================
-- This schema is in 3NF: `jobs` references `customer_id`/`assignee_id` by
-- id only (no customer or crew-member attributes copied in), and `Address`
-- is inlined only because it has no identity or lifecycle apart from its
-- Job (that's table-splitting an owned value object, not denormalization —
-- there is no "addresses" table to normalize against).
--
-- Where I *would* denormalize, and why I didn't here: a `customer_name`
-- column on `jobs` would save a join on every list view, at the cost of
-- going stale whenever a customer renames themselves (or needs an event-
-- driven sync to stay correct). This assessment's Contacts/Customers
-- module doesn't exist yet, so there's nothing to denormalize FROM —
-- seeing the trade-off matter is exactly the point of Part 4.3's
-- write-up (see database/README.md), which covers when I'd make that
-- call for real, and how integration events would keep the copy in sync.
