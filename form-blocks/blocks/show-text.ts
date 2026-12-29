// The part that Message Bar and Empty State share. It only writes text, so nothing in the
// parameter runs as code.
import { BlockText, TextPart } from '../block-text';
import { applyTheme, followForm, formAround, hideBlock, icon, parameter } from './page';

function link(text: string, url: string): HTMLAnchorElement {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.textContent = text;
  return anchor;
}

const node = (part: TextPart) => (typeof part === 'string' ? part : link(part.text, part.url));

/** Hides the block on a saved record, and after the first save of a new one. */
async function hideWhenSaved(): Promise<void> {
  const form = await formAround();
  if (form) {
    followForm(form, () => {
      if (form.data.entity.getId()) {
        void hideBlock(form);
      }
    });
  }
}

export function showText(name: string, source: string, text: BlockText): void {
  void applyTheme();
  if (text.untilSaved) {
    void hideWhenSaved();
    if (parameter('id')) {
      return;
    }
  }
  const block = document.createElement('div');
  block.className = name;
  block.setAttribute('role', 'note');
  const words = document.createElement('div');
  if (text.title) {
    const title = document.createElement('b');
    title.textContent = text.title;
    words.append(title, ' ');
  }
  const body = document.createElement('span');
  body.append(...text.body.map(node));
  words.append(body);
  block.append(icon(source), words);
  document.body.replaceChildren(block);
}
