// The page of the Key Figures. It reads columns of the form around it.
import { KeyFigure, keyFigures, readKeyFigures } from '../key-figures';
import { applyTheme, followColumns, formAround, language, messageOf, parameter } from './page';

function text(element: string, className: string, words: string): HTMLElement {
  const part = document.createElement(element);
  part.className = className;
  part.textContent = words;
  part.title = words;
  return part;
}

function figureOf({ name, value, note }: KeyFigure): HTMLElement {
  const figure = document.createElement('div');
  figure.append(text('dt', 'name', name), text('dd', 'value', value));
  if (note) {
    figure.append(text('dd', 'note', note));
  }
  return figure;
}

const fail = (error: unknown) => {
  document.body.textContent = `Key Figures: ${messageOf(error)}`;
};

async function start(): Promise<void> {
  const settings = readKeyFigures(parameter('data'), language());
  const form = await formAround();
  if (form) {
    followColumns(form, () => {
      try {
        const list = document.createElement('dl');
        list.append(...keyFigures(form, settings).map(figureOf));
        document.body.replaceChildren(list);
      } catch (error) {
        fail(error);
      }
    });
  }
}

start().catch(fail);
void applyTheme();
