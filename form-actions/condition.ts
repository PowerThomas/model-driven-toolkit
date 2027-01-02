import {
  choiceColumn,
  choiceNumbers,
  hasChoices,
  selectedNumbers,
} from '../core/form/choice-column';
import { FormColumn, FormContext } from '../core/form/form';
import { SettingError } from '../core/parameters';
import { columnOf } from './column';
import { showMistake } from './rule';
import { STAGE, stageCondition } from './stage';

const WORDS = new Set(['empty', 'filled']);

/** "No" is an answer, so a yes/no column with that value is not empty. */
function stateOf(column: FormColumn): string {
  const value = column.getValue();
  const isEmpty = (value ?? '') === '' || (Array.isArray(value) && value.length === 0);
  return isEmpty ? 'empty' : 'filled';
}

/** A number only works for a column with choices. */
function choiceCondition(
  form: FormContext,
  name: string | undefined,
  numbers: readonly string[],
  position?: string,
) {
  const other = name ? form.getAttribute(name) : null;
  if (other && !hasChoices(other)) {
    throw new SettingError(
      `the column "${name ?? ''}" is not a choice, choices, yes/no or status column. For this column you can only use "filled" or "empty".`,
    );
  }
  const column = choiceColumn(form, name, position);
  const wanted = choiceNumbers(column, numbers);
  return { column, isMet: () => selectedNumbers(column).some((value) => wanted.has(value)) };
}

/** "empty" and "filled" work for every column, also together with choices. */
function columnCondition(
  form: FormContext,
  name: string | undefined,
  values: readonly string[],
  position = 'second',
) {
  const words = values.map((value) => value.toLowerCase()).filter((value) => WORDS.has(value));
  const numbers = values.filter((value) => !WORDS.has(value.toLowerCase()));
  const choice =
    words.length === 0 || numbers.length > 0
      ? choiceCondition(form, name, numbers, position)
      : undefined;
  const column = choice?.column ?? columnOf(form, name, position);
  return { column, isMet: () => words.includes(stateOf(column)) || choice?.isMet() === true };
}

/** One condition: a column has one of the values, or the process is in one of the stages. */
export function condition(
  form: FormContext,
  columnName: string | undefined,
  values: readonly string[],
  position?: string,
): { column: { addOnChange(handler: () => void): void }; isMet: () => boolean } {
  if (columnName?.toLowerCase() === STAGE) {
    return stageCondition(form, values, (error) => {
      showMistake('process stage', form, error);
    });
  }
  return columnCondition(form, columnName, values, position);
}
