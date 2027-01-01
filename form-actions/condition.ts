import { choiceColumn, choiceNumbers, selectedNumbers } from '../core/form/choice-column';
import { showMistake } from './rule';
import { STAGE, stageCondition } from './stage';
import { FormContext } from '../core/form/form';

/** One condition: a choice column has one of the values, or the process is in one of the stages. */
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
  const column = choiceColumn(form, columnName, position);
  const wanted = choiceNumbers(column, values);
  return { column, isMet: () => selectedNumbers(column).some((value) => wanted.has(value)) };
}
