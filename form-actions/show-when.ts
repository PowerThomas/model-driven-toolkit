import { withoutNote } from '../core/parameters';
import { FormContext, FormEvent } from '../core/form/form';
import { condition } from './condition';
import { findSection } from '../core/form/sections';
import { findTab } from './places';
import { requireOnLoad, startRule } from './rule';

type Place = { setVisible(isVisible: boolean): void };

function showWhen(place: Place, form: FormContext, columnName: string, values: string[]) {
  const { column, isMet } = condition(form, columnName, values);
  return {
    apply: () => {
      place.setVisible(isMet());
    },
    follow: (run: () => void) => {
      column.addOnChange(run);
    },
  };
}

/** Shows a tab when a column has one of the values, and hides it otherwise. */
export function showTabWhen(event: FormEvent, ...parameters: unknown[]): void {
  const [tabName, columnName, ...values] = parameters.map(withoutNote);
  startRule('showTabWhen', event, (form) => {
    requireOnLoad(event);
    return showWhen(findTab(form, tabName), form, columnName, values);
  });
}

/** Shows a section when a column has one of the values, and hides it otherwise. */
export function showSectionWhen(event: FormEvent, ...parameters: unknown[]): void {
  const [sectionName, columnName, ...values] = parameters.map(withoutNote);
  startRule('showSectionWhen', event, (form) => {
    requireOnLoad(event);
    return showWhen(findSection(form, sectionName), form, columnName, values);
  });
}
