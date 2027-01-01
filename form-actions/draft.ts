import { EditableColumn, FormContext, FormEvent } from '../core/form/form';
import { withoutNote } from '../core/parameters';
import { condition } from './condition';
import { requireOnLoad, startRule } from './rule';

const REQUIRED = 'required';

/** The rules that see a draft now, for each form. */
const drafts = new WeakMap<FormContext, Set<object>>();

/** A draft does not have to be complete yet. */
export const isDraft = (form: FormContext): boolean => (drafts.get(form)?.size ?? 0) > 0;

/** Lets the user save without the required columns, when a column has one of the values. */
export function allowDraftWhen(event: FormEvent, ...parameters: unknown[]): void {
  const [columnName, ...values] = parameters.map(withoutNote);
  startRule('allowDraftWhen', event, (form) => {
    requireOnLoad(event);
    const { column, isMet } = condition(form, columnName, values, 'first');
    const rule = {};
    /** Only what this rule made optional becomes required again. */
    const changed = new Set<EditableColumn>();
    const rules = drafts.get(form) ?? new Set();
    drafts.set(form, rules);
    const open = () => {
      rules.add(rule);
      form
        .getAttribute()
        .filter((item) => item.getRequiredLevel() === REQUIRED)
        .forEach((item) => {
          item.setRequiredLevel('recommended');
          changed.add(item);
        });
    };
    const close = () => {
      rules.delete(rule);
      changed.forEach((item) => {
        item.setRequiredLevel(REQUIRED);
      });
      changed.clear();
    };
    return {
      apply: () => {
        if (isMet()) {
          open();
        } else {
          close();
        }
      },
      follow: (run) => {
        column.addOnChange(run);
      },
    };
  });
}
