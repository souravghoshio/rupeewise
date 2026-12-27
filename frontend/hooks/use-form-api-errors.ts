import { useEffect } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import { ApiError } from '@/services/api-client';

/**
 * Shows field errors from the API under their inputs and returns the message, if any, that
 * belongs to the form as a whole.
 */
export function useFormApiErrors<T extends FieldValues, Output>(
  form: UseFormReturn<T, unknown, Output>,
  error: Error | null,
): string | null {
  const { setError, getValues } = form;
  const fields = error instanceof ApiError ? error.fields : [];
  const known = fields.filter(({ field }) => field in getValues());

  useEffect(() => {
    if (!(error instanceof ApiError)) return;
    for (const { field, message } of error.fields) {
      if (field in getValues()) setError(field as Path<T>, { message });
    }
  }, [error, setError, getValues]);

  if (!error || (known.length > 0 && known.length === fields.length)) return null;
  return error.message;
}
