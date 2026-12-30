// The page of the Stepper. It reads a choice column of the form around it.
import { choiceColumn } from '../../core/form/choice-column';
import current from '../icons/radio_button_24_filled.svg';
import done from '../icons/checkmark_circle_24_filled.svg';
import next from '../icons/circle_24_regular.svg';
import outside from '../icons/error_circle_24_filled.svg';
import { readStepSettings, StepList, stepList } from '../step-list';
import { applyTheme, followForm, formAround, icon, messageOf, parameter } from './page';

type StepState = 'done' | 'current' | 'next' | 'outside';

const stateOf = (index: number, place: number): StepState => {
  if (index === place) {
    return 'current';
  }
  return index < place ? 'done' : 'next';
};

const ICONS = new Map<StepState, string>([
  ['done', done],
  ['current', current],
  ['next', next],
  ['outside', outside],
]);

const HIDDEN = new Map<StepState, string>([
  ['done', 'Done: '],
  ['outside', 'Now: '],
]);

function step(text: string, state: StepState): HTMLLIElement {
  const item = document.createElement('li');
  item.className = state;
  if (state === 'current' || state === 'outside') {
    item.setAttribute('aria-current', 'step');
  }
  const hidden = document.createElement('span');
  hidden.className = 'hidden';
  hidden.textContent = HIDDEN.get(state) ?? '';
  const name = document.createElement('span');
  name.className = 'name';
  name.title = text;
  name.append(hidden, text);
  item.append(icon(ICONS.get(state) ?? next), name);
  return item;
}

function show({ steps, current: place, outside: other }: StepList): void {
  const list = document.createElement('ol');
  list.append(...steps.map((text, index) => step(text, stateOf(index, place))));
  if (other) {
    list.append(step(other, 'outside'));
  }
  document.body.replaceChildren(list);
}

/** The form designer has no form around the block. An existing record is never in the designer. */
function showExample(): void {
  if (!parameter('id')) {
    show({ steps: ['Step 1', 'Step 2', 'Step 3'], current: 1 });
  }
}

async function start(): Promise<void> {
  const { column: name, values } = readStepSettings(parameter('data'));
  const form = await formAround(showExample);
  if (!form) {
    return;
  }
  const column = choiceColumn(form, name);
  const update = () => {
    show(stepList(column, values));
  };
  column.addOnChange(update);
  followForm(form, update);
  window.addEventListener('pagehide', () => {
    column.removeOnChange(update);
  });
}

start().catch((error: unknown) => {
  document.body.textContent = `Stepper: ${messageOf(error)}`;
});
void applyTheme();
