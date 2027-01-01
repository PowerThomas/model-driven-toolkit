import { EditableColumn, FormContext, FormEvent, FormField } from '../core/form/form';
import { ownLanguage, splitLanguages } from '../core/languages';
import { isDraft } from './draft';
import { afterEveryRule, requireOnLoad, startRule } from './rule';

/** The save mode of the platform for saving by itself, while the user is still busy. */
const AUTO_SAVE = 70;

/** The message of the maker in the language of the user, or else the standard message. */
export function messageFor(event: FormEvent, own: string, standard: string): string {
  const [main, ...others] = splitLanguages(own);
  const language = String(event.getContext().userSettings.languageId);
  return (ownLanguage(others, language) ?? main).trim() || standard;
}

export function showError(fields: readonly FormField[], id: string, message?: string): void {
  fields.forEach((field) => {
    if (message) {
      field.setNotification?.(message, id);
    } else {
      field.clearNotification?.(id);
    }
  });
}

const tabOf = (field: FormField) => field.getParent()?.getParent?.();

/** A section or tab can be hidden while the field itself still says that it is visible. */
const isVisible = (field: FormField) =>
  field.getVisible() &&
  (field.getParent()?.getVisible?.() ?? true) &&
  (tabOf(field)?.getVisible() ?? true);

/** Shows the user where the error is, also on another tab. A field on the open tab goes first. */
function goTo(fields: readonly FormField[]): void {
  const field =
    fields.find((item) => tabOf(item)?.getDisplayState() === 'expanded') ??
    fields.find((item) => tabOf(item)) ??
    fields[0];
  field.setFocus();
}

interface SaveCheck {
  fields: readonly FormField[];
  /** The check runs again when one of these changes, as soon as the user has seen the error. */
  columns: readonly EditableColumn[];
  /** What is wrong, or undefined. */
  problem: () => string | undefined;
}

/**
 * Checks when the user saves, so nobody sees an error while still filling in the form. A draft is
 * not checked, and neither is a column without a visible field: the user could not solve it. Power
 * Apps does the same with a required column. Saving by itself only waits, without an error.
 */
export function startSaveCheck(
  action: string,
  event: FormEvent,
  id: string,
  prepare: (form: FormContext) => SaveCheck,
): void {
  startRule(action, event, (form) => {
    requireOnLoad(event);
    const { fields, columns, problem } = prepare(form);
    let isShown = false;
    const show = (message?: string) => {
      isShown = message !== undefined;
      showError(fields, id, message);
    };
    const problemNow = () => (isDraft(form) || !fields.some(isVisible) ? undefined : problem());
    form.data.entity.addOnSave((save) => {
      const message = problemNow();
      const args = save.getEventArgs();
      const isByUser = args.getSaveMode() !== AUTO_SAVE;
      if (isByUser) {
        show(message);
      }
      if (message) {
        // With more errors, the user goes to the first one.
        if (isByUser && !args.isDefaultPrevented()) {
          goTo(fields.filter(isVisible));
        }
        args.preventDefault();
      }
    });
    const checkAgain = () => {
      if (isShown) {
        show(problemNow());
      }
    };
    afterEveryRule(form, checkAgain);
    return {
      apply: checkAgain,
      follow: (run) => {
        columns.forEach((column) => {
          column.addOnChange(run);
        });
      },
    };
  });
}
