import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCreateJob } from '../use-create-job.hook';

const createJobAction = vi.fn();

vi.mock('../../actions/create-job.action', () => ({
  createJobAction: (...args: unknown[]) => createJobAction(...args),
}));

beforeEach(() => {
  createJobAction.mockReset();
});

const VALID_FIELDS = {
  title: 'Roof repair',
  description: 'Replace shingles',
  street: '1 Main St',
  city: 'Austin',
  state: 'TX',
  zipCode: '78701',
  customerId: 'cust-1',
  scheduledDate: '',
  assigneeId: '',
};

describe('useCreateJob — reducer + validation', () => {
  it('starts with empty values and idle status', () => {
    const { result } = renderHook(() => useCreateJob());
    expect(result.current.state.status).toBe('idle');
    expect(result.current.state.values.title).toBe('');
  });

  it('setField updates a single field and clears its error', () => {
    const { result } = renderHook(() => useCreateJob());

    act(() => {
      result.current.setField('title', 'Gutter cleaning');
    });

    expect(result.current.state.values.title).toBe('Gutter cleaning');
  });

  it('submit blocks and reports errors when required fields are missing', async () => {
    const { result } = renderHook(() => useCreateJob());

    await act(async () => {
      await result.current.submit();
    });

    expect(createJobAction).not.toHaveBeenCalled();
    expect(result.current.state.errors.title).toBeDefined();
    expect(result.current.state.errors.street).toBeDefined();
  });

  it('rejects a scheduled date in the past', async () => {
    const { result } = renderHook(() => useCreateJob());

    act(() => {
      for (const [field, value] of Object.entries(VALID_FIELDS)) {
        result.current.setField(field as keyof typeof VALID_FIELDS, value);
      }
      result.current.setField('scheduledDate', '2000-01-01');
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(createJobAction).not.toHaveBeenCalled();
    expect(result.current.state.errors.scheduledDate).toBeDefined();
  });
});

describe('useCreateJob — server action call', () => {
  it('calls createJobAction with the form values and resets on success', async () => {
    createJobAction.mockResolvedValue({ ok: true, value: { id: 'job-123' } });
    const onCreated = vi.fn();
    const { result } = renderHook(() => useCreateJob(onCreated));

    act(() => {
      for (const [field, value] of Object.entries(VALID_FIELDS)) {
        result.current.setField(field as keyof typeof VALID_FIELDS, value);
      }
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(createJobAction).toHaveBeenCalledWith(expect.objectContaining({ title: 'Roof repair' }));
    expect(onCreated).toHaveBeenCalledWith('job-123');
    await waitFor(() => expect(result.current.state.status).toBe('idle'));
    expect(result.current.state.values.title).toBe('');
  });

  it('surfaces a submit error without resetting the form', async () => {
    createJobAction.mockResolvedValue({ ok: false, error: 'Customer not found' });
    const { result } = renderHook(() => useCreateJob());

    act(() => {
      for (const [field, value] of Object.entries(VALID_FIELDS)) {
        result.current.setField(field as keyof typeof VALID_FIELDS, value);
      }
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(result.current.state.status).toBe('error');
    expect(result.current.state.submitError).toBe('Customer not found');
    expect(result.current.state.values.title).toBe('Roof repair');
  });
});
