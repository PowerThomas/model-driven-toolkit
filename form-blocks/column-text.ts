// Names and values of columns, as a user reads them.
import { isDate } from '../core/day';
import { HostColumn, HostForm } from '../core/host/host-form';
import { SettingError } from '../core/parameters';

export function findColumn(form: HostForm, name: string): HostColumn {
  const column = form.getAttribute(name);
  if (!column) {
    throw new SettingError(
      `the column "${name}" is not on this form. Check the logical name, or add the column. It may be hidden.`,
    );
  }
  return column;
}

/** The label of the field, so the name is in the language of the user. */
export const labelOf = (column: HostColumn): string =>
  column.controls
    .get()
    .map((field) => field.getLabel())
    .find((label) => label !== '') ?? column.getName();

export function numberText(column: HostColumn, value: number): string {
  const digits = column.getPrecision?.() ?? 0;
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

const isLookup = (value: unknown): value is { name?: string } =>
  typeof value === 'object' && value !== null && 'name' in value;

export function valueText(column: HostColumn): string {
  const value = column.getValue();
  if (value === null || value === undefined || value === '') {
    return '---';
  }
  const options = column.getOptions?.();
  if (options) {
    const chosen = [value].flat().map(Number);
    return options
      .filter((option) => option.text !== '' && chosen.includes(option.value))
      .map((option) => option.text)
      .join(', ');
  }
  if (typeof value === 'number') {
    return numberText(column, value);
  }
  if (isDate(value)) {
    return value.toLocaleDateString();
  }
  if (Array.isArray(value)) {
    return value
      .filter(isLookup)
      .map((row) => row.name ?? '')
      .join(', ');
  }
  return typeof value === 'string' ? value : '---';
}
