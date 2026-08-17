/**
 * Part 1.1(B) — PathKeys<T>
 *
 * Produces a union of dot-notation paths to every leaf property of `T`.
 *
 *   type P = PathKeys<{ a: { b: string; c: { d: number } } }>
 *   //   => "a.b" | "a.c.d"
 *
 * Arrays, Dates, RegExps, Maps, Sets and functions are treated as leaves
 * (we don't descend into array indices or Map/Set internals — that isn't
 * representable as a finite dot-path union in general).
 */

type OpaqueLeaf = Date | RegExp | Map<unknown, unknown> | Set<unknown> | ((...args: never[]) => unknown);

type IsPlainObject<T> = T extends OpaqueLeaf
  ? false
  : T extends readonly unknown[]
    ? false
    : T extends object
      ? true
      : false;

// Guards against infinite recursion on self-referential / very deep types.
type Prev = [never, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export type PathKeys<T, Depth extends number = 10> = Depth extends never
  ? never
  : T extends object
    ? {
        [K in keyof T & (string | number)]: IsPlainObject<T[K]> extends true
          ? `${K}.${PathKeys<T[K], Prev[Depth]>}`
          : `${K}`;
      }[keyof T & (string | number)]
    : never;
