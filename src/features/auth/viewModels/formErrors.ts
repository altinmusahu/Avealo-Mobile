import { ApiError, NETWORK_ERROR_MESSAGE } from '@/services/api/apiClient';

export type FormErrors<Field extends string> = {
  /** Message shown above the submit button. */
  form?: string;
  /** Message shown under each input. */
  fields: Partial<Record<Field, string>>;
};

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Turns any thrown error into form + field messages for the given fields. */
export function toFormErrors<Field extends string>(
  error: unknown,
  fields: readonly Field[],
): FormErrors<Field> {
  if (!(error instanceof ApiError)) {
    console.warn(error);
    return { form: NETWORK_ERROR_MESSAGE, fields: {} };
  }

  const result: FormErrors<Field> = { fields: {} };
  for (const field of fields) {
    const message = error.fieldErrors[field]?.[0];
    if (message) result.fields[field] = message;
  }

  // Validation errors are explained per field; everything else goes on top.
  const hasFieldMessages = Object.keys(result.fields).length > 0;
  if (!hasFieldMessages) {
    result.form =
      error.status === 429
        ? 'Too many attempts. Please wait a moment and try again.'
        : error.message;
  }
  return result;
}
