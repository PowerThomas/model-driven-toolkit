import { EditableColumn, FormContext, FormEvent } from '../core/form/form';
import { SettingError, withoutNote } from '../core/parameters';
import { columnOf } from './column';
import { findFields } from './places';
import { messageFor, startSaveCheck } from './save-check';

const columnIn = (form: FormContext, name: string) =>
  columnOf(form, name.split('/').pop(), 'first');

/** Power Apps sees "no" as an answer, so a required yes/no column never stops the user. */
export function requireYes(event: FormEvent, ...parameters: unknown[]): void {
  const [name = '', ownMessage = ''] = parameters.map(withoutNote);
  startSaveCheck('requireYes', event, `mdt-yes-${name}`, (form) => {
    const column = columnIn(form, name);
    if (column.getAttributeType() !== 'boolean') {
      throw new SettingError(`the column "${column.getName()}" is not a yes/no column.`);
    }
    const message = messageFor(event, ownMessage, 'This must be yes before you can save.');
    return {
      fields: findFields(form, name),
      columns: [column],
      problem: () => (column.getValue() === true ? undefined : message),
    };
  });
}

const NUMBERS = new Set(['integer', 'decimal', 'double', 'money']);

function numberColumn(form: FormContext, name: string): EditableColumn {
  const column = columnIn(form, name);
  if (!NUMBERS.has(column.getAttributeType())) {
    throw new SettingError(`the column "${column.getName()}" is not a number or currency column.`);
  }
  return column;
}

const numberIn = (column: EditableColumn) => Number(column.getValue() ?? 0);

const inWords = (value: number) =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 }).format(value);

/** Less than this is not a difference, but the way a computer counts decimals. */
const ROUNDING = 0.000001;

/** Checks that some numbers together are the same as the total. */
export function checkTotal(event: FormEvent, ...parameters: unknown[]): void {
  const [name = '', partNames = '', ownMessage = ''] = parameters.map(withoutNote);
  startSaveCheck('checkTotal', event, `mdt-total-${name}`, (form) => {
    const total = numberColumn(form, name);
    const names = partNames.split(/\s*,\s*/).filter(Boolean);
    if (names.length < 2) {
      throw new SettingError(
        'the second value must be two or more number columns, with a comma between them, in one pair of quotes.',
      );
    }
    const parts = names.map((part) => numberColumn(form, part));
    const message = messageFor(
      event,
      ownMessage,
      'The total is {total}, but the parts together are {sum}. The difference is {difference}.',
    );
    return {
      fields: findFields(form, name),
      columns: [total, ...parts],
      problem: () => {
        const sum = parts.reduce((result, part) => result + numberIn(part), 0);
        const difference = Math.abs(sum - numberIn(total));
        return difference < ROUNDING
          ? undefined
          : message
              .replace('{total}', inWords(numberIn(total)))
              .replace('{sum}', inWords(sum))
              .replace('{difference}', inWords(difference));
      },
    };
  });
}
