import { SettingError, withoutNote } from '../core/parameters';
import { choiceColumn, choiceNumbers, selectedNumbers } from '../core/form/choice-column';
import { FormContext, FormEvent, FormTab } from '../core/form/form';
import { startRule } from './rule';

function findTab(form: FormContext, name: string | undefined): FormTab {
  const tabs = form.ui.tabs.get();
  const tab = tabs.find((candidate) => candidate.getName() === name);
  if (!tab) {
    const names = tabs.map((candidate) => `"${candidate.getName()}"`).join(', ');
    throw new SettingError(
      `there is no tab with the name "${name ?? ''}". The tabs on this form are ${names}.`,
    );
  }
  return tab;
}

/** Shows a tab when a column has one of the values, and hides it otherwise. */
export function showTabWhen(event: FormEvent, ...parameters: unknown[]): void {
  const [tabName, columnName, ...values] = parameters.map(withoutNote);
  startRule('showTabWhen', event, (form) => {
    const tab = findTab(form, tabName);
    const column = choiceColumn(form, columnName);
    const wanted = choiceNumbers(column, values);
    return {
      apply: () => {
        tab.setVisible(selectedNumbers(column).some((value) => wanted.has(value)));
      },
      follow: (run) => {
        column.addOnChange(run);
      },
    };
  });
}
