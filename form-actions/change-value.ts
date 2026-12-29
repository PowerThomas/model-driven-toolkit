import { withoutNote, SettingError } from '../core/parameters';
import { EditableColumn, FormContext, FormEvent } from '../core/form/form';
import { changeValue, columnOf } from './column';
import { condition } from './condition';
import { runOnce } from './rule';
import { valueFor } from './value';

function clearable(form: FormContext, name: string | undefined): EditableColumn {
  const column = columnOf(form, name, 'first');
  if (column.getAttributeType() === 'boolean' || column.getName() === 'statecode') {
    throw new SettingError(`the column "${column.getName()}" cannot be empty. Use setValue.`);
  }
  return column;
}

/** Fills in a column, at the moment of the event handler. */
export function setValue(event: FormEvent, ...parameters: unknown[]): void {
  const [columnName, text] = parameters.map(withoutNote);
  runOnce('setValue', event, (form) => {
    if (parameters.length > 2) {
      throw new SettingError('there are too many values. Use setValueWhen for a condition.');
    }
    const column = columnOf(form, columnName, 'first');
    const value = valueFor(column, text, event);
    return () => {
      changeValue(column, value);
    };
  });
}

/** Fills in a column, only when another column has one of the values at that moment. */
export function setValueWhen(event: FormEvent, ...parameters: unknown[]): void {
  const [columnName, text, conditionName, ...values] = parameters.map(withoutNote);
  runOnce('setValueWhen', event, (form) => {
    const column = columnOf(form, columnName, 'first');
    const value = valueFor(column, text, event);
    const { isMet } = condition(form, conditionName, values, 'third');
    return () => {
      if (isMet()) {
        changeValue(column, value);
      }
    };
  });
}

/** Empties one or more columns, at the moment of the event handler. */
export function clearValue(event: FormEvent, ...parameters: unknown[]): void {
  const [first, ...others] = parameters.map(withoutNote);
  runOnce('clearValue', event, (form) => {
    const columns = [first, ...others].map((name) => clearable(form, name));
    return () => {
      columns.forEach((column) => {
        changeValue(column, null);
      });
    };
  });
}

/** Empties a column, only when another column has one of the values at that moment. */
export function clearValueWhen(event: FormEvent, ...parameters: unknown[]): void {
  const [columnName, conditionName, ...values] = parameters.map(withoutNote);
  runOnce('clearValueWhen', event, (form) => {
    const column = clearable(form, columnName);
    const { isMet } = condition(form, conditionName, values);
    return () => {
      if (isMet()) {
        changeValue(column, null);
      }
    };
  });
}
