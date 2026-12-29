import { SettingError } from '../core/parameters';
import { FormContext, FormEvent } from '../core/form/form';

function formOf(event: FormEvent | undefined, action: string): FormContext {
  // Without the execution context there is no form to show a message on, so this one is thrown.
  if (typeof event?.getFormContext !== 'function') {
    throw new SettingError(
      `Form Actions, ${action}: select "Pass execution context as first parameter" in the event handler.`,
    );
  }
  return event.getFormContext();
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
  try {
    const { apply, follow } = prepare(form);
    follow(apply);
    form.data.addOnLoad(apply);
    apply();
  } catch (error) {
    if (!(error instanceof SettingError)) {
      throw error;
    }
    const message = `Form Actions, ${action}: ${error.message}`;
    console.error(message);
    form.ui.setFormNotification(message, 'WARNING', message);
  }
}
