import { describe, expectTypeOf, it } from 'vitest';
import type { PathKeys } from '../types/path-keys';

describe('PathKeys<T> (compile-time)', () => {
  it('matches the spec example exactly', () => {
    type Input = { a: { b: string; c: { d: number } } };
    expectTypeOf<PathKeys<Input>>().toEqualTypeOf<'a.b' | 'a.c.d'>();
  });

  it('produces a single-level union for flat objects', () => {
    type Input = { id: string; count: number };
    expectTypeOf<PathKeys<Input>>().toEqualTypeOf<'id' | 'count'>();
  });

  it('treats arrays and Dates as leaves', () => {
    type Input = { tags: string[]; when: Date };
    expectTypeOf<PathKeys<Input>>().toEqualTypeOf<'tags' | 'when'>();
  });
});
