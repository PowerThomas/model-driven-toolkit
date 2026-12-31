import { withoutNote } from '../core/parameters';
import { FormContext, FormEvent, FormField } from '../core/form/form';
import { condition } from './condition';
import { findSection } from '../core/form/sections';
import { fieldsIn, findFields } from './places';
import { requireOnLoad, startRule } from './rule';

/** The rules that lock a field now. A field opens again when no rule locks it anymore. */
const locks = new WeakMap<FormField, Set<object>>();

function lock(field: FormField, rule: object): void {
  const rules = locks.get(field);
  if (rules) {
    rules.add(rule);
  } else if (!field.getDisabled()) {
    // A field that was already read-only is not ours, so no rule ever opens it.
    locks.set(field, new Set([rule]));
    field.setDisabled(true);
  }
}

function unlock(field: FormField, rule: object): void {
  const rules = locks.get(field);
  if (rules?.delete(rule) && rules.size === 0) {
    locks.delete(field);
    field.setDisabled(false);
  }
}

function lockWhen(
  action: string,
  event: FormEvent,
  parameters: unknown[],
  find: (form: FormContext, name: string | undefined) => FormField[],
): void {
  const [name, columnName, ...values] = parameters.map(withoutNote);
  startRule(action, event, (form) => {
    requireOnLoad(event);
    const fields = find(form, name);
    const { column, isMet } = condition(form, columnName, values);
    const rule = {};
    return {
      apply: () => {
        const change = isMet() ? lock : unlock;
        fields.forEach((field) => {
          change(field, rule);
        });
      },
      follow: (run) => {
        column.addOnChange(run);
      },
    };
  });
}

/** Makes a field read-only when a column has one of the values. */
export function lockFieldWhen(event: FormEvent, ...parameters: unknown[]): void {
  lockWhen('lockFieldWhen', event, parameters, findFields);
}

/** Makes every field of a section read-only when a column has one of the values. */
export function lockSectionWhen(event: FormEvent, ...parameters: unknown[]): void {
  lockWhen('lockSectionWhen', event, parameters, (form, name) => fieldsIn(findSection(form, name)));
}
