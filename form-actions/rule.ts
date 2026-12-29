import { SettingError } from '../core/parameters';
import { FormContext, FormEvent } from '../core/form/form';

const NEW_RECORD = new Set([1, 5]);
const CLOSED_RECORD = new Set([3, 4]);

function formOf(event: FormEvent | undefined, action: string): FormContext {
  // Without the execution context there is no form to show a message on, so this one is thrown.
  if (typeof event?.getFormContext !== 'function') {
    throw new SettingError(
      `Form Actions, ${action}: select "Pass execution context as first parameter" in the event handler.`,
    );
  }
  return event.getFormContext();
}

const isChange = (event: FormEvent) =>
  typeof event.getEventSource()?.getAttributeType === 'function';

const isSave = (event: FormEvent) => typeof event.getEventArgs()?.getSaveMode === 'function';

/** Shows a mistake in the settings on the form. Any other error is not hidden. */
export function withMessage(action: string, form: FormContext, run: () => void): void {
  try {
    run();
  } catch (error) {
    if (!(error instanceof SettingError)) {
      throw error;
    }
    const message = `Form Actions, ${action}: ${error.message}`;
    console.error(message);
    form.ui.setFormNotification(message, 'WARNING', message);
  }
}

/**
 * Runs a rule when the form loads, after every change of its column and after the data is refreshed.
 * A mistake in the settings leaves the form as it was designed and shows a message.
 */
export function startRule(
  action: string,
  event: FormEvent | undefined,
  prepare: (form: FormContext) => { apply: () => void; follow: (run: () => void) => void },
): void {
  const form = formOf(event, action);
  withMessage(action, form, () => {
    const { apply, follow } = prepare(form);
    follow(apply);
    form.data.addOnLoad(apply);
    apply();
  });
}

/** A rule follows its column itself. On another event it would start again every time. */
export function requireOnLoad(event: FormEvent): void {
  if (isChange(event) || isSave(event)) {
    throw new SettingError(
      'move this event handler to On Load of the form. The rule follows changes by itself.',
    );
  }
}

/**
 * Runs once, at the moment the maker chose. On Load it only runs for a new record: otherwise opening
 * an existing record would change it. The settings are always checked, so a mistake shows early.
 */
export function runOnce(
  action: string,
  event: FormEvent | undefined,
  prepare: (form: FormContext) => () => void,
): void {
  const form = formOf(event, action);
  withMessage(action, form, () => {
    const run = prepare(form);
    const type = form.ui.getFormType();
    const isRightMoment =
      event !== undefined && (isChange(event) || isSave(event) || NEW_RECORD.has(type));
    if (isRightMoment && !CLOSED_RECORD.has(type)) {
      run();
    }
  });
}
