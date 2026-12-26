export type ErrorCode =
  'INVALID_REQUEST' | 'CAPABILITY_UNAVAILABLE' | 'BUSY' | 'PANE_NOT_FOUND' | 'HOST_ERROR';

export class OperationError extends Error {
  public constructor(
    public readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'OperationError';
  }
}

export function invalid(message: string): OperationError {
  return new OperationError('INVALID_REQUEST', message);
}

export function unavailable(feature: string): OperationError {
  return new OperationError('CAPABILITY_UNAVAILABLE', `${feature} is not available in this host.`);
}

function messageOf(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String(error.message);
  }
  return typeof error === 'string' ? error : '';
}

/** The host rejects with plain objects as well as errors, so normalise both. */
export function toOperationError(error: unknown): OperationError {
  return error instanceof OperationError
    ? error
    : new OperationError('HOST_ERROR', messageOf(error) || 'The host reported an unknown error.');
}

/** True when the host exposes a method that it does not actually implement. */
export function isNotImplemented(error: unknown): boolean {
  return /not (?:implemented|supported)/i.test(messageOf(error));
}
