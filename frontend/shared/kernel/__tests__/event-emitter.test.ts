import { describe, expect, it, vi } from 'vitest';
import { createTypedEventEmitter } from '../types/event-emitter';

type AppEvents = {
  'job:created': { jobId: string; title: string };
  'job:completed': { jobId: string; completedAt: Date };
};

describe('createTypedEventEmitter', () => {
  it('invokes a registered handler with the correctly typed payload', () => {
    const emitter = createTypedEventEmitter<AppEvents>();
    const handler = vi.fn();

    emitter.on('job:created', handler);
    emitter.emit('job:created', { jobId: '1', title: 'Roof repair' });

    expect(handler).toHaveBeenCalledWith({ jobId: '1', title: 'Roof repair' });
  });

  it('stops invoking a handler after off()', () => {
    const emitter = createTypedEventEmitter<AppEvents>();
    const handler = vi.fn();

    emitter.on('job:created', handler);
    emitter.off('job:created', handler);
    emitter.emit('job:created', { jobId: '1', title: 'Roof repair' });

    expect(handler).not.toHaveBeenCalled();
  });

  it('the unsubscribe function returned by on() removes only that handler', () => {
    const emitter = createTypedEventEmitter<AppEvents>();
    const a = vi.fn();
    const b = vi.fn();

    const unsubscribeA = emitter.on('job:created', a);
    emitter.on('job:created', b);
    unsubscribeA();
    emitter.emit('job:created', { jobId: '2', title: 'Gutter install' });

    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalledTimes(1);
  });

  it('keeps event channels independent', () => {
    const emitter = createTypedEventEmitter<AppEvents>();
    const createdHandler = vi.fn();
    const completedHandler = vi.fn();

    emitter.on('job:created', createdHandler);
    emitter.on('job:completed', completedHandler);
    emitter.emit('job:completed', { jobId: '3', completedAt: new Date('2026-01-01') });

    expect(createdHandler).not.toHaveBeenCalled();
    expect(completedHandler).toHaveBeenCalledTimes(1);
  });
});
