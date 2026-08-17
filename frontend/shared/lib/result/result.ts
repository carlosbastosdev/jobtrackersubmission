/**
 * Discriminated-union Result type mirroring the backend's `Result<T>`
 * (backend/src/SharedKernel/Result.cs) so the same "no exceptions for
 * expected failures" philosophy holds on both sides of the wire.
 */
export type Result<T, E = string> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}

export function isOk<T, E>(result: Result<T, E>): result is { ok: true; value: T } {
  return result.ok;
}
