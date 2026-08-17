/**
 * Part 1.2 — Type-Safe QueryBuilder<T>
 *
 *   const result = new QueryBuilder<Job>('jobs')
 *     .select('id', 'title', 'status')
 *     .where('status', 'eq', 'completed')
 *     .orderBy('title', 'asc')
 *     .limit(10)
 *     .build();
 *
 * - `.select()` narrows the fields available to `.where()` / `.orderBy()`.
 * - `.where()`'s 3rd argument must be assignable to the selected field's type.
 * - `.orderBy()` only accepts fields that were selected.
 * - The SELECT clause is derived with template literal types (`SelectClause`);
 *   the WHERE/ORDER BY/LIMIT fragments are necessarily built at runtime
 *   because their *values* (not just field names) are runtime data — you
 *   can't encode `status = 'completed'` as a type when 'completed' is a
 *   value passed at call time, not a type parameter. `build()`'s return
 *   type stays exactly `{ query: string; params: unknown[] }` per spec.
 */

export type ComparisonOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'in';

type Join<Fields extends readonly string[], Sep extends string> = Fields extends readonly [
  infer Head extends string,
  ...infer Rest extends string[],
]
  ? Rest extends []
    ? Head
    : `${Head}${Sep}${Join<Rest, Sep>}`
  : '';

/** Template-literal-typed SELECT clause, e.g. `SELECT id, title FROM jobs`. */
export type SelectClause<
  Table extends string,
  Fields extends readonly string[],
> = `SELECT ${Join<Fields, ', '>} FROM ${Table}`;

interface WhereClause<T> {
  readonly field: keyof T;
  readonly operator: ComparisonOperator;
  readonly value: unknown;
}

interface OrderByClause<T> {
  readonly field: keyof T;
  readonly direction: 'asc' | 'desc';
}

export interface BuiltQuery {
  readonly query: string;
  readonly params: unknown[];
}

export class QueryBuilder<T, Selected extends keyof T = keyof T> {
  private readonly table: string;
  private readonly fields: ReadonlyArray<Selected>;
  private readonly wheres: ReadonlyArray<WhereClause<T>>;
  private readonly orderByClause: OrderByClause<T> | undefined;
  private readonly limitValue: number | undefined;

  constructor(
    table: string,
    fields: ReadonlyArray<Selected> = [] as unknown as ReadonlyArray<Selected>,
    wheres: ReadonlyArray<WhereClause<T>> = [],
    orderByClause?: OrderByClause<T>,
    limitValue?: number,
  ) {
    this.table = table;
    this.fields = fields;
    this.wheres = wheres;
    this.orderByClause = orderByClause;
    this.limitValue = limitValue;
  }

  /** Narrows the builder to only the given fields for subsequent calls. */
  select<const K extends readonly (keyof T)[]>(...fields: K): QueryBuilder<T, K[number]> {
    return new QueryBuilder<T, K[number]>(this.table, fields);
  }

  /** `field` must have been selected; `value` must match that field's type. */
  where<K extends Selected>(field: K, operator: ComparisonOperator, value: T[K]): QueryBuilder<T, Selected> {
    return new QueryBuilder<T, Selected>(
      this.table,
      this.fields,
      [...this.wheres, { field, operator, value }],
      this.orderByClause,
      this.limitValue,
    );
  }

  /** `field` must have been selected. */
  orderBy(field: Selected, direction: 'asc' | 'desc' = 'asc'): QueryBuilder<T, Selected> {
    return new QueryBuilder<T, Selected>(this.table, this.fields, this.wheres, { field, direction }, this.limitValue);
  }

  limit(n: number): QueryBuilder<T, Selected> {
    return new QueryBuilder<T, Selected>(this.table, this.fields, this.wheres, this.orderByClause, n);
  }

  build(): BuiltQuery {
    const params: unknown[] = [];
    const selectList = this.fields.length > 0 ? this.fields.join(', ') : '*';
    let query = `SELECT ${selectList} FROM ${this.table}`;

    if (this.wheres.length > 0) {
      const clauses = this.wheres.map((w) => {
        params.push(w.value);
        return `${String(w.field)} ${sqlOperator(w.operator)} $${params.length}`;
      });
      query += ` WHERE ${clauses.join(' AND ')}`;
    }

    if (this.orderByClause) {
      query += ` ORDER BY ${String(this.orderByClause.field)} ${this.orderByClause.direction.toUpperCase()}`;
    }

    if (this.limitValue !== undefined) {
      params.push(this.limitValue);
      query += ` LIMIT $${params.length}`;
    }

    return { query, params };
  }
}

function sqlOperator(op: ComparisonOperator): string {
  switch (op) {
    case 'eq':
      return '=';
    case 'neq':
      return '<>';
    case 'gt':
      return '>';
    case 'gte':
      return '>=';
    case 'lt':
      return '<';
    case 'lte':
      return '<=';
    case 'like':
      return 'LIKE';
    case 'in':
      return 'IN';
  }
}
