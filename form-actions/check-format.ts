import { FormEvent } from '../core/form/form';
import { SettingError, withoutNote } from '../core/parameters';
import { columnOf } from './column';
import { readFormat } from './formats';
import { findFields } from './places';
import { requireOnLoad, startRule } from './rule';
import { messageFor, showError } from './save-check';

const TEXT = new Set(['string', 'memo']);

/**
 * Shows an error at a field and stops saving, as long as the text does not have the right format.
 * A value that was already saved stays as it is until somebody changes it. Otherwise an old mistake
 * would stop the user from saving something else. A right value is saved in one way, such as an IBAN
 * without spaces, so searching and comparing work.
 */
export function checkFormat(event: FormEvent, ...parameters: unknown[]): void {
  const [name, formatText = '', ownMessage = ''] = parameters.map(withoutNote);
  startRule('checkFormat', event, (form) => {
    requireOnLoad(event);
    const fields = findFields(form, name);
    const column = columnOf(form, name.split('/').pop(), 'first');
    if (!TEXT.has(column.getAttributeType())) {
      throw new SettingError(`the column "${column.getName()}" is not a text column.`);
    }
    const format = readFormat(formatText);
    const message = messageFor(event, ownMessage, format.message);
    const id = `mdt-format-${name}-${formatText}`;
    const isWrong = () => {
      const value = column.getValue();
      return typeof value === 'string' && column.getIsDirty() && !format.isValid(value);
    };
    /** Power Apps also reports a change of the server after saving. That value is not dirty. */
    const tidyUp = () => {
      const value = column.getValue();
      if (
        format.tidy &&
        typeof value === 'string' &&
        column.getIsDirty() &&
        format.isValid(value)
      ) {
        const tidied = format.tidy(value);
        if (tidied !== value) {
          column.setValue(tidied);
        }
      }
    };
    return {
      apply: () => {
        showError(fields, id, isWrong() ? message : undefined);
      },
      follow: (run) => {
        column.addOnChange(() => {
          tidyUp();
          run();
        });
      },
    };
  });
}
