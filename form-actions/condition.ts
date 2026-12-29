import { choiceColumn, choiceNumbers, selectedNumbers } from '../core/form/choice-column';
import { FormColumn, FormContext } from '../core/form/form';

/** One condition: a choice column has one of the values. */
export function condition(
  form: FormContext,
  columnName: string | undefined,
  values: readonly string[],
  position?: string,
): { column: FormColumn; isMet: () => boolean } {
  const column = choiceColumn(form, columnName, position);
  const wanted = choiceNumbers(column, values);
  return { column, isMet: () => selectedNumbers(column).some((value) => wanted.has(value)) };
}
