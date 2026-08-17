/**
 * Part 1.1(C) — createTypedEventEmitter<Events>()
 *
 * `Events` maps event names to their payload type. `on`/`off`/`emit` are
 * fully type-checked against that map with zero `any` casts.
 */

export type EventMap = Record<string, unknown>;

export type EventHandler<Payload> = (payload: Payload) => void;

export interface TypedEventEmitter<Events extends EventMap> {
  on<E extends keyof Events>(event: E, handler: EventHandler<Events[E]>): () => void;
  off<E extends keyof Events>(event: E, handler: EventHandler<Events[E]>): void;
  emit<E extends keyof Events>(event: E, payload: Events[E]): void;
}

export function createTypedEventEmitter<Events extends EventMap>(): TypedEventEmitter<Events> {
  // One Set per event key. Because the Set is keyed by a specific `E`,
  // storing it in a single map that's indexed by `keyof Events` requires
  // the value type to be the union of all handlers — which is exactly
  // what `EventHandler<Events[keyof Events]>` widens to, no `any` needed.
  const listeners = new Map<keyof Events, Set<EventHandler<Events[keyof Events]>>>();

  function getBucket<E extends keyof Events>(event: E): Set<EventHandler<Events[E]>> {
    let bucket = listeners.get(event);
    if (!bucket) {
      bucket = new Set();
      listeners.set(event, bucket);
    }
    // `Set<EventHandler<Events[E]>>` and `Set<EventHandler<Events[keyof Events]>>`
    // are the same runtime object; narrowing the static view back to `E`
    // is sound because `getBucket` is only ever called with that same `E`.
    return bucket as Set<EventHandler<Events[E]>>;
  }

  return {
    on(event, handler) {
      getBucket(event).add(handler);
      return () => getBucket(event).delete(handler);
    },
    off(event, handler) {
      getBucket(event).delete(handler);
    },
    emit(event, payload) {
      for (const handler of getBucket(event)) {
        handler(payload);
      }
    },
  };
}
