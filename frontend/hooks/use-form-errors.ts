import { useEffect } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import { AppError } from '@/utils/app-error';

/**
 * Shows errors that belong to fields under their inputs and returns the message, if any, that
 * belongs to the form as a whole.
 */
export function useFormErrors<T extends FieldValues, Output>(
  form: UseFormReturn<T, unknown, Output>,
  error: Error | null,
): string | null {
  const { setError, getValues } = form;
  const fields = error instanceof AppError ? error.fields : [];
  const known = fields.filter(({ field }) => field in getValues());

  useEffect(() => {
    if (!(error instanceof AppError)) return;
    for (const { field, message } of error.fields) {
      if (field in getValues()) setError(field as Path<T>, { message });
    }
  }, [error, setError, getValues]);

  if (!error || (known.length > 0 && known.length === fields.length)) return null;
  return error.message;
}
