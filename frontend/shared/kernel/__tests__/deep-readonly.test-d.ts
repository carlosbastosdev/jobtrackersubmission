import { describe, expectTypeOf, it } from 'vitest';
import type { DeepReadonly } from '../types/deep-readonly';

describe('DeepReadonly<T> (compile-time)', () => {
  it('makes flat object properties readonly', () => {
    type Input = { a: string; b: number };
    type Output = DeepReadonly<Input>;
    expectTypeOf<Output>().toEqualTypeOf<{ readonly a: string; readonly b: number }>();
  });

  it('recurses into nested objects', () => {
    type Input = { a: { b: { c: string } } };
    type Output = DeepReadonly<Input>;
    expectTypeOf<Output>().toEqualTypeOf<{ readonly a: { readonly b: { readonly c: string } } }>();
  });

  it('turns arrays into ReadonlyArray of the deep-readonly item', () => {
    type Input = { items: { id: string }[] };
    type Output = DeepReadonly<Input>;
    expectTypeOf<Output['items']>().toEqualTypeOf<ReadonlyArray<{ readonly id: string }>>();
  });

  it('preserves tuple arity and per-slot types', () => {
    type Input = { pair: [string, { id: number }] };
    type Output = DeepReadonly<Input>;
    expectTypeOf<Output['pair']>().toEqualTypeOf<readonly [string, { readonly id: number }]>();
  });

  it('turns Map<K, V> into ReadonlyMap<K, DeepReadonly<V>>', () => {
    type Input = { byId: Map<string, { name: string }> };
    type Output = DeepReadonly<Input>;
    expectTypeOf<Output['byId']>().toEqualTypeOf<ReadonlyMap<string, { readonly name: string }>>();
  });

  it('turns Set<V> into ReadonlySet<DeepReadonly<V>>', () => {
    type Input = { tags: Set<{ label: string }> };
    type Output = DeepReadonly<Input>;
    expectTypeOf<Output['tags']>().toEqualTypeOf<ReadonlySet<{ readonly label: string }>>();
  });

  it('leaves primitives untouched', () => {
    expectTypeOf<DeepReadonly<string>>().toEqualTypeOf<string>();
    expectTypeOf<DeepReadonly<number>>().toEqualTypeOf<number>();
    expectTypeOf<DeepReadonly<null>>().toEqualTypeOf<null>();
  });

  it('leaves Date as an opaque leaf, not recursed into', () => {
    type Input = { when: Date };
    expectTypeOf<DeepReadonly<Input>['when']>().toEqualTypeOf<Date>();
  });
});
