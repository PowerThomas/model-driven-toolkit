// The page of the Accordion. It is the title of its own section, and hides the rest of it.
import chevron from '../icons/chevron_right_20_regular.svg';
import { Accordion, startsOpen } from '../accordion';
import { applyTheme, followColumns, formAround, icon, messageOf, ownItem, parameter } from './page';

async function start(): Promise<void> {
  const isOpen = startsOpen(parameter('data'));
  const form = await formAround();
  const block = form && (await ownItem(form));
  const section = block?.getParent();
  if (!form || !block || !section) {
    // Without its own form there is no title, and nothing can close.
    return;
  }
  const accordion = new Accordion(form, block, section, isOpen);
  const heading = document.createElement('h2');
  const button = document.createElement('button');
  button.type = 'button';
  button.append(icon(chevron), section.getLabel());
  heading.append(button);
  document.body.replaceChildren(heading);
  const show = () => {
    button.setAttribute('aria-expanded', String(accordion.opened));
  };
  button.addEventListener('click', () => {
    accordion.toggle();
    show();
  });
  window.addEventListener('pagehide', () => {
    accordion.release();
  });
  followColumns(form, () => {
    accordion.update();
    show();
  });
}

start().catch((error: unknown) => {
  document.body.textContent = `Accordion: ${messageOf(error)}`;
});
void applyTheme();
