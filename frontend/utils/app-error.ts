type FieldError = { field: string; message: string };

/** A problem the user can do something about. The message is shown as it is. */
export class AppError extends Error {
  constructor(
    readonly code: string,
    message: string,
    /** The inputs to blame, when the problem belongs to a form. */
    readonly fields: FieldError[] = [],
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFound = (thing: string) => new AppError('not_found', `${thing} not found.`);

export const invalidField = (field: string, message: string) =>
  new AppError('invalid_field', message, [{ field, message }]);
