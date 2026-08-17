/**
 * Part 1.1(A) — DeepReadonly<T>
 *
 * Recursively makes every property of `T` readonly, including nested
 * objects, arrays, tuples, Maps and Sets. Primitives (string, number,
 * boolean, bigint, symbol, null, undefined) and opaque built-ins
 * (Date, RegExp, functions) are returned as-is: they are already
 * immutable-by-convention or not meaningfully "deep readonly-able".
 */

// Built-ins we intentionally do NOT recurse into — they are treated as
// leaves even though `typeof x === 'object'`.
type OpaqueBuiltin = Date | RegExp | ((...args: never[]) => unknown);

type IsTuple<T extends readonly unknown[]> = number extends T['length'] ? false : true;

/** Recursively applies DeepReadonly across a tuple, preserving each slot's type. */
type DeepReadonlyTuple<T extends readonly unknown[]> = T extends readonly [
  infer Head,
  ...infer Tail,
]
  ? readonly [DeepReadonly<Head>, ...DeepReadonlyTuple<Tail>]
  : T extends readonly []
    ? readonly []
    : never;

export type DeepReadonly<T> = T extends OpaqueBuiltin
  ? T
  : T extends Map<infer K, infer V>
    ? ReadonlyMap<DeepReadonly<K>, DeepReadonly<V>>
    : T extends ReadonlyMap<infer K, infer V>
      ? ReadonlyMap<DeepReadonly<K>, DeepReadonly<V>>
      : T extends Set<infer V>
        ? ReadonlySet<DeepReadonly<V>>
        : T extends ReadonlySet<infer V>
          ? ReadonlySet<DeepReadonly<V>>
          : T extends readonly unknown[]
            ? IsTuple<T> extends true
              ? DeepReadonlyTuple<T>
              : ReadonlyArray<DeepReadonly<T[number]>>
            : T extends object
              ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
              : T;
