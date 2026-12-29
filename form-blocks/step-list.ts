import { choiceNumbers, selectedNumbers } from '../core/form/choice-column';
import { FormColumn } from '../core/form/form';
import { SettingError } from '../core/parameters';
import { cleanLines } from './text';

export interface StepSettings {
  column: string;
  values: string[];
}

export interface StepList {
  steps: string[];
  /** The place of the current step, or -1. */
  current: number;
  /** The current value when it is not one of the steps, such as Rejected. */
  outside?: string;
}

/** Reads "contoso_phase" or "contoso_phase | 100000000, 100000001". */
export function readStepSettings(data: string): StepSettings {
  const [column = '', values = ''] = cleanLines(data)
    .split('|')
    .map((part) => part.trim());
  if (!/^\w+$/.test(column)) {
    throw new SettingError(
      'fill in the logical name of a choice column in Custom parameter data. For example: contoso_phase',
    );
  }
  return {
    column,
    values: values
      .split(',')
      .map((value) => value.trim())
      .filter((value) => value !== ''),
  };
}

/** The names come from the column, so they are always in the language of the user. */
export function stepList(column: FormColumn, values: string[]): StepList {
  const wanted = values.length > 0 ? choiceNumbers(column, values) : null;
  const options = (column.getOptions?.() ?? []).filter((option) => option.text !== '');
  const steps = wanted ? options.filter((option) => wanted.has(option.value)) : options;
  const [value] = selectedNumbers(column);
  const current = steps.findIndex((option) => option.value === value);
  const outside = current < 0 ? options.find((option) => option.value === value) : undefined;
  return {
    steps: steps.map((option) => option.text),
    current,
    ...(outside && { outside: outside.text }),
  };
}
