-- =============================================================================
-- Part 4.2 — Optimized search query
--
-- Search jobs for a tenant with: full-text search (title + description),
-- multi-status filter, scheduled-date range, cursor-based pagination, and
-- a per-job photo count. This is the raw-SQL equivalent of
-- backend/src/Modules/Jobs/Infrastructure/Repositories/JobRepository.Search.cs
-- (which builds the same predicate via LINQ; EF/Npgsql can't translate a
-- row-value tuple comparison, so that version decomposes the cursor
-- predicate into the OR/AND form — see the note below).
--
-- Parameters:
--   $1 organization_id   uuid
--   $2 search_text       text            (NULL/'' to skip full-text filtering)
--   $3 statuses          varchar[]       (NULL/'{}' to skip status filtering)
--   $4 date_from         timestamptz     (nullable)
--   $5 date_to           timestamptz     (nullable)
--   $6 cursor_created_at timestamptz     (nullable — NULL means "first page")
--   $7 cursor_id         uuid            (nullable)
--   $8 page_size         int
-- =============================================================================

SELECT
    j.id,
    j.title,
    j.description,
    j.status,
    j.street,
    j.city,
    j.state,
    j.zip_code,
    j.scheduled_date,
    j.assignee_id,
    j.customer_id,
    j.created_at_utc,
    j.updated_at_utc,
    (
        SELECT count(*)
        FROM jobs.job_photos p
        WHERE p.job_id = j.id
    ) AS photo_count
FROM jobs.jobs j
WHERE j.organization_id = $1
    AND ($2 IS NULL OR $2 = '' OR j.search_vector @@ plainto_tsquery('english', $2))
    AND ($3 IS NULL OR cardinality($3) = 0 OR j.status = ANY ($3))
    AND ($4 IS NULL OR j.scheduled_date >= $4)
    AND ($5 IS NULL OR j.scheduled_date <= $5)
    -- Keyset/cursor predicate: "strictly after the last row of the
    -- previous page", in the same (created_at_utc DESC, id DESC) order
    -- as the ORDER BY below. Native row-value comparison — Postgres
    -- evaluates this lexicographically, which is exactly a keyset seek.
    AND (
        $6::timestamptz IS NULL
        OR (j.created_at_utc, j.id) < ($6::timestamptz, $7::uuid)
    )
ORDER BY j.created_at_utc DESC, j.id DESC
LIMIT $8;

-- =============================================================================
-- Indexing strategy
-- =============================================================================
-- * ix_jobs_organization_id_status (organization_id, status) covers the
--   tenant filter + status filter together — the two predicates present
--   on almost every request.
-- * ix_jobs_search_vector (GIN on the generated `search_vector` column)
--   makes the full-text predicate an index scan instead of a sequential
--   scan across every row's title/description.
-- * ix_jobs_created_at_utc_id (created_at_utc DESC, id DESC) is what
--   makes both the ORDER BY and the keyset predicate above satisfiable
--   from a single index scan: Postgres seeks directly to the row after
--   the cursor and reads forward — no earlier rows are touched at all.
--
-- =============================================================================
-- Why cursor pagination instead of OFFSET (Part 4.2)
-- =============================================================================
-- `OFFSET n LIMIT k` makes Postgres walk and discard the first `n` matching
-- rows on every single request — cost grows linearly with how deep into
-- the result set the page is (page 500 at 20/page still scans ~10,000
-- rows just to throw them away). It's also unstable under concurrent
-- writes: if a row is inserted/deleted ahead of the current offset while
-- a user is paging, they'll see a duplicate or skip a row entirely.
--
-- Cursor/keyset pagination instead encodes "the last row you saw" (here,
-- `(created_at_utc, id)`) and asks the index directly for "the next rows
-- after that point" — an index seek, O(log n) to find the start position
-- plus O(page size) to read it, regardless of how many pages deep you
-- are. It's also stable: a row inserted after your cursor position simply
-- doesn't affect the page you're currently reading. The one trade-off is
-- you lose "jump to page 47" random access — which this UI never needed
-- (Part 2's `pagination.cursor` in `entities/job/model/job.types.ts` is
-- next-page-only by design).
