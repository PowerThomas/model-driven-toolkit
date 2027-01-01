import { HostColumn, HostForm } from '../core/host/host-form';
import { SettingError } from '../core/parameters';
import { namesIn, split } from './block-text';
import { findColumn, labelOf, numberText } from './column-text';
import { cleanLines } from './text';

const COLORS: readonly string[] = ['brand', 'success', 'warning', 'error', 'neutral'];

const EXAMPLE = 'For example: contoso_paid, contoso_open | contoso_total';

export interface ProgressSettings {
  parts: { column: string; color?: string }[];
  /** A number or the name of a column. Empty means that the parts together are the whole bar. */
  max: string;
}

function readPart(text: string): ProgressSettings['parts'][number] {
  const words: readonly (string | undefined)[] = text.split(':').map((part) => part.trim());
  const [column = '', color, ...rest] = words;
  if (!/^\w+$/.test(column) || rest.length > 0) {
    throw new SettingError(`"${text}" must be the logical name of a number column. ${EXAMPLE}`);
  }
  if (color !== undefined && !COLORS.includes(color)) {
    throw new SettingError(`the color "${color}" must be ${COLORS.join(', ')}.`);
  }
  return { column, ...(color !== undefined && { color }) };
}

/** Reads "contoso_paid: success, contoso_open | contoso_total". */
export function readProgress(data: string): ProgressSettings {
  const [columns = '', max = '', ...rest] = split(cleanLines(data));
  const parts = namesIn(columns).map(readPart);
  if (parts.length === 0) {
    throw new SettingError(`fill in the logical name of a number column. ${EXAMPLE}`);
  }
  if (!/^\w*$/.test(max) || rest.length > 0) {
    throw new SettingError(`the part after | must be one number or one column. ${EXAMPLE}`);
  }
  if (parts.length === 1 && max === '') {
    throw new SettingError(
      `add the maximum after the column. For example: ${parts[0].column} | 100`,
    );
  }
  return { parts, max };
}

export interface ProgressPart {
  name: string;
  text: string;
  color?: string;
  /** Of the whole bar, from 0 to 100. */
  percent: number;
}

function numberIn(column: HostColumn): number {
  const value = column.getValue();
  if (value !== null && value !== undefined && typeof value !== 'number') {
    throw new SettingError(`the column "${column.getName()}" is not a number column.`);
  }
  return value ?? 0;
}

const maximum = (form: HostForm, max: string) =>
  /^\d*$/.test(max) ? Number(max) : numberIn(findColumn(form, max));

/** When the parts are more than the maximum, they fill the bar together. */
export function progressParts(form: HostForm, { parts, max }: ProgressSettings): ProgressPart[] {
  const numbers = parts.map(({ column: name, color }) => {
    const column = findColumn(form, name);
    return { column, color, value: numberIn(column) };
  });
  const sum = numbers.reduce((total, { value }) => total + Math.max(value, 0), 0);
  const whole = Math.max(maximum(form, max), sum);
  return numbers.map(({ column, color, value }) => ({
    name: labelOf(column),
    text: numberText(column, value),
    ...(color !== undefined && { color }),
    percent: whole > 0 ? (Math.max(value, 0) / whole) * 100 : 0,
  }));
}
