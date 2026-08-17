'use client';

import { useCallback, useReducer } from 'react';
import { createJobAction } from '../actions/create-job.action';

export type CreateJobField =
  | 'title'
  | 'description'
  | 'street'
  | 'city'
  | 'state'
  | 'zipCode'
  | 'customerId'
  | 'scheduledDate'
  | 'assigneeId';

export type CreateJobFormValues = Record<CreateJobField, string>;

export interface CreateJobFormState {
  readonly values: CreateJobFormValues;
  readonly errors: Partial<Record<CreateJobField, string>>;
  readonly status: 'idle' | 'submitting' | 'error' | 'success';
  readonly submitError: string | null;
}

type CreateJobFormAction =
  | { type: 'FIELD_CHANGED'; field: CreateJobField; value: string }
  | { type: 'VALIDATION_FAILED'; errors: Partial<Record<CreateJobField, string>> }
  | { type: 'SUBMIT_STARTED' }
  | { type: 'SUBMIT_SUCCEEDED' }
  | { type: 'SUBMIT_FAILED'; error: string }
  | { type: 'RESET' };

const EMPTY_VALUES: CreateJobFormValues = {
  title: '',
  description: '',
  street: '',
  city: '',
  state: '',
  zipCode: '',
  customerId: '',
  scheduledDate: '',
  assigneeId: '',
};

const INITIAL_STATE: CreateJobFormState = {
  values: EMPTY_VALUES,
  errors: {},
  status: 'idle',
  submitError: null,
};

// Part 2.3(3) — useReducer: several fields (values, errors, submission
// status) change together atomically on every action, which is exactly
// the case useReducer is meant for over several useState calls.
function createJobFormReducer(state: CreateJobFormState, action: CreateJobFormAction): CreateJobFormState {
  switch (action.type) {
    case 'FIELD_CHANGED':
      return {
        ...state,
        values: { ...state.values, [action.field]: action.value },
        errors: { ...state.errors, [action.field]: undefined },
      };
    case 'VALIDATION_FAILED':
      return { ...state, errors: action.errors, status: 'error' };
    case 'SUBMIT_STARTED':
      return { ...state, status: 'submitting', submitError: null };
    case 'SUBMIT_SUCCEEDED':
      return INITIAL_STATE;
    case 'SUBMIT_FAILED':
      return { ...state, status: 'error', submitError: action.error };
    case 'RESET':
      return INITIAL_STATE;
    default:
      return state;
  }
}

function validate(values: CreateJobFormValues): Partial<Record<CreateJobField, string>> {
  const errors: Partial<Record<CreateJobField, string>> = {};
  if (!values.title.trim()) errors.title = 'Title is required.';
  if (!values.street.trim()) errors.street = 'Street is required.';
  if (!values.city.trim()) errors.city = 'City is required.';
  if (!values.state.trim()) errors.state = 'State is required.';
  if (!values.zipCode.trim()) errors.zipCode = 'ZIP code is required.';
  if (!values.customerId.trim()) errors.customerId = 'Customer is required.';
  if (values.scheduledDate && new Date(values.scheduledDate).getTime() < Date.now() - 24 * 60 * 60 * 1000) {
    errors.scheduledDate = 'Scheduled date cannot be in the past.';
  }
  return errors;
}

export interface UseCreateJobResult {
  readonly state: CreateJobFormState;
  readonly setField: (field: CreateJobField, value: string) => void;
  readonly submit: () => Promise<void>;
  readonly reset: () => void;
}

export function useCreateJob(onCreated?: (jobId: string) => void): UseCreateJobResult {
  const [state, dispatch] = useReducer(createJobFormReducer, INITIAL_STATE);

  const setField = useCallback((field: CreateJobField, value: string) => {
    dispatch({ type: 'FIELD_CHANGED', field, value });
  }, []);

  const submit = useCallback(async () => {
    const errors = validate(state.values);
    if (Object.keys(errors).length > 0) {
      dispatch({ type: 'VALIDATION_FAILED', errors });
      return;
    }

    dispatch({ type: 'SUBMIT_STARTED' });
    const result = await createJobAction(state.values);

    if (result.ok) {
      dispatch({ type: 'SUBMIT_SUCCEEDED' });
      onCreated?.(result.value.id);
    } else {
      dispatch({ type: 'SUBMIT_FAILED', error: result.error });
    }
  }, [state.values, onCreated]);

  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);

  return { state, setField, submit, reset };
}
