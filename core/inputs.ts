import { invalid } from './operation-error';

export type TextInput = string | null | undefined;

export function text(value: TextInput): string | undefined {
  return (value ?? '').trim() || undefined;
}

export function required(value: TextInput, property: string): string {
  const result = text(value);
  if (!result) {
    throw invalid(`${property} is required.`);
  }
  return result;
}

export const isGuid = (value: string): boolean =>
  /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(value);

export function guid(value: TextInput, property: string): string | undefined {
  const result = text(value)?.replace(/^\{|\}$/g, '');
  if (result && !isGuid(result)) {
    throw invalid(`${property} must be a GUID.`);
  }
  return result;
}

/** The Client API returns some ids as "{ABC...}". Makers get one format from every control. */
export function plainId(id: string): string {
  return id.replace(/[{}]/g, '').toLowerCase();
}

export function logicalName(value: TextInput, property: string): string | undefined {
  const result = text(value);
  if (result && !/^\w+$/.test(result)) {
    throw invalid(`${property} must be a logical name, for example "account".`);
  }
  return result;
}

/** Studio passes 0 or blank for an unset number, so both mean "use the default". */
export function positive(value: number | null | undefined, property: string): number | undefined {
  if (!value) {
    return undefined;
  }
  if (!Number.isFinite(value) || value < 0) {
    throw invalid(`${property} must be a positive number.`);
  }
  return value;
}

/** Splits a semicolon or comma separated list. */
export function list(value: TextInput): string[] {
  return (value ?? '')
    .split(/[;,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}
