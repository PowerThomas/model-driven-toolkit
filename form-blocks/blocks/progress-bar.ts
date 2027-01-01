// The page of the Progress Bar. It reads number columns of the form around it.
import { progressParts, ProgressPart, readProgress } from '../progress';
import { applyTheme, followColumns, formAround, messageOf, parameter } from './page';

function segment({ percent, color }: ProgressPart, index: number): HTMLElement {
  const part = document.createElement('div');
  part.className = color ?? `shade${String(index % 4)}`;
  part.style.width = `${String(percent)}%`;
  return part;
}

function legendItem({ name, text, color }: ProgressPart, index: number): HTMLLIElement {
  const item = document.createElement('li');
  const dot = document.createElement('i');
  dot.className = color ?? `shade${String(index % 4)}`;
  const value = document.createElement('b');
  value.textContent = text;
  item.append(dot, name, ' ', value);
  return item;
}

function show(parts: ProgressPart[]): void {
  const bar = document.createElement('div');
  bar.className = 'bar';
  // The list below it has the same values in words.
  bar.setAttribute('aria-hidden', 'true');
  bar.append(...parts.filter(({ percent }) => percent > 0).map(segment));
  const legend = document.createElement('ul');
  legend.append(...parts.map(legendItem));
  if (parts.length === 1) {
    const share = document.createElement('li');
    share.className = 'share';
    share.textContent = `${String(Math.round(parts[0].percent))}%`;
    legend.append(share);
  }
  document.body.replaceChildren(bar, legend);
}

const fail = (error: unknown) => {
  document.body.textContent = `Progress Bar: ${messageOf(error)}`;
};

async function start(): Promise<void> {
  const settings = readProgress(parameter('data'));
  const form = await formAround();
  if (form) {
    followColumns(form, () => {
      try {
        show(progressParts(form, settings));
      } catch (error) {
        fail(error);
      }
    });
  }
}

start().catch(fail);
void applyTheme();
