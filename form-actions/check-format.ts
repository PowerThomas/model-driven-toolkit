import { FormEvent } from '../core/form/form';
import { ownLanguage, splitLanguages } from '../core/languages';
import { SettingError, withoutNote } from '../core/parameters';
import { columnOf } from './column';
import { readFormat } from './formats';
import { findFields } from './places';
import { requireOnLoad, startRule } from './rule';

const TEXT = new Set(['string', 'memo']);

function messageIn(text: string, language: string): string {
  const [main, ...others] = splitLanguages(text);
  return (ownLanguage(others, language) ?? main).trim();
}

/**
 * Shows an error at a field and stops saving, as long as the text does not have the right format.
 * A value that was already saved stays as it is until somebody changes it. Otherwise an old mistake
 * would stop the user from saving something else.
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
    const language = String(event.getContext().userSettings.languageId);
    const message = messageIn(ownMessage, language) || format.message;
    const id = `mdt-format-${name}-${formatText}`;
    const isWrong = () => {
      const value = column.getValue();
      return typeof value === 'string' && column.getIsDirty() && !format.isValid(value);
    };
    return {
      apply: () => {
        const show = isWrong();
        fields.forEach((field) => {
          if (show) {
            field.setNotification?.(message, id);
          } else {
            field.clearNotification?.(id);
          }
        });
      },
      follow: (run) => {
        column.addOnChange(run);
      },
    };
  });
}
