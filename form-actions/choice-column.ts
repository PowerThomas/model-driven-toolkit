import { FormColumn, FormContext } from './form';
import { RuleError } from './rule';

const COLUMN_TYPES = new Set(['optionset', 'multiselectoptionset', 'boolean']);

const quote = (text: string) => `"${text}"`;

export function choiceColumn(form: FormContext, name: string | undefined): FormColumn {
  if (!name) {
    throw new RuleError('the second value must be the logical name of a column.');
  }
  const column = form.getAttribute(name);
  if (!column) {
    throw new RuleError(
      `the column ${quote(name)} is not on this form. Check the logical name, or add the column. It may be hidden.`,
    );
  }
  if (!COLUMN_TYPES.has(column.getAttributeType())) {
    throw new RuleError(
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
  return example ? ` For example ${quote(`${String(example.value)} ${example.text}`)}.` : '';
}

/** Reads "100000001 Corporate". Only the number counts; the label is there for people. */
function choiceNumber(column: FormColumn, value: string): number {
  const match = /^\s*(-?\d+)(?:\s|$)/.exec(value);
  if (!match) {
    throw new RuleError(
      `${quote(value)} must start with the number of the choice.${hintFor(column, value)}`,
    );
  }
  const number = Number(match[1]);
  const options = choicesOf(column);
  if (options.length > 0 && !options.some((option) => Number(option.value) === number)) {
    throw new RuleError(
      `the column has no choice with the number ${String(number)}.${hintFor(column, value.slice(match[0].length))}`,
    );
  }
  return number;
}

export function choiceNumbers(column: FormColumn, values: readonly unknown[]): Set<number> {
  if (values.length === 0) {
    throw new RuleError(`add at least one value of the column.${hintFor(column, '')}`);
  }
  return new Set(values.map((value) => choiceNumber(column, String(value))));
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
