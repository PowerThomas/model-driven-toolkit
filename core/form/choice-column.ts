import { SettingError } from '../parameters';
import { FormColumn } from './form';

const COLUMN_TYPES = new Set(['optionset', 'multiselectoptionset', 'boolean']);

const quote = (text: string) => `"${text}"`;

export const hasChoices = (column: FormColumn) => COLUMN_TYPES.has(column.getAttributeType());

export function choiceColumn<TColumn extends FormColumn>(
  form: { getAttribute(name: string): TColumn | null },
  name: string | undefined,
  position = 'second',
): TColumn {
  if (!name) {
    throw new SettingError(`the ${position} value must be the logical name of a column.`);
  }
  const column = form.getAttribute(name);
  if (!column) {
    throw new SettingError(
      `the column ${quote(name)} is not on this form. Check the logical name, or add the column. It may be hidden.`,
    );
  }
  if (!hasChoices(column)) {
    throw new SettingError(
      `the column ${quote(name)} is not a choice, choices, yes/no or status column.`,
    );
  }
  return column;
}

/** The choices without the empty one that the platform can add. */
const choicesOf = (column: FormColumn) =>
  (column.getOptions?.() ?? []).filter((option) => option.text !== '');

function hintFor(column: FormColumn, text: string): string {
  const options = choicesOf(column);
  const match = options.find((option) => option.text.toLowerCase() === text.trim().toLowerCase());
  const example = match ?? options.find((option) => option.value >= 0);
  return example ? ` For example ${quote(`${String(example.value)} // ${example.text}`)}.` : '';
}

function choiceNumber(column: FormColumn, value: string): number {
  if (!/^-?\d+$/.test(value)) {
    const label = value.replace(/^-?\d+\s+/, '');
    throw new SettingError(
      `${quote(value)} must be the number of the choice. A label is a note and goes after //.${hintFor(column, label)}`,
    );
  }
  const number = Number(value);
  const options = choicesOf(column);
  if (options.length > 0 && !options.some((option) => String(option.value) === String(number))) {
    throw new SettingError(
      `the column has no choice with the number ${value}.${hintFor(column, '')}`,
    );
  }
  return number;
}

export function choiceNumbers(column: FormColumn, values: readonly string[]): Set<number> {
  if (values.length === 0) {
    throw new SettingError(`add at least one value of the column.${hintFor(column, '')}`);
  }
  return new Set(values.map((value) => choiceNumber(column, value)));
}

/** The selected options as numbers. Yes is 1 and no is 0. */
export function selectedNumbers(column: FormColumn): number[] {
  const value = column.getValue();
  if (typeof value === 'boolean') {
    return [value ? 1 : 0];
  }
  if (Array.isArray(value)) {
    return value.map(Number);
  }
  return typeof value === 'number' ? [value] : [];
}
