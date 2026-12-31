// The page of the Tab List. It only has the tabs. The form shows and hides the rest.
import more from '../icons/more_horizontal_20_regular.svg';
import { fittingTabs, readTabList, TabList } from '../tab-list';
import {
  applyTheme,
  followColumns,
  formAround,
  icon,
  language,
  messageOf,
  ownItem,
  parameter,
} from './page';

/** The width of the menu button, in pixels. */
const MENU = 40;

interface Tab {
  title: string;
  button: HTMLButtonElement;
}

function tabOf(title: string): Tab {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('role', 'tab');
  const text = document.createElement('span');
  text.dataset.title = title;
  text.textContent = title;
  button.append(text);
  return { title, button };
}

/** A block cannot draw outside its own rows. The list of a select element can. */
function menuOf(): { menu: HTMLElement; list: HTMLSelectElement } {
  const list = document.createElement('select');
  list.setAttribute('aria-label', 'More tabs');
  const menu = document.createElement('div');
  menu.className = 'menu';
  menu.append(icon(more), list);
  return { menu, list };
}

const MOVES = new Map([
  ['ArrowRight', 1],
  ['ArrowDown', 1],
  ['ArrowLeft', -1],
  ['ArrowUp', -1],
]);

async function start(): Promise<void> {
  const settings = readTabList(parameter('data'), language());
  const tabs = settings.tabs.map((tab) => tabOf(tab.title));
  const bar = document.createElement('div');
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-orientation', settings.isVertical ? 'vertical' : 'horizontal');
  bar.append(...tabs.map((tab) => tab.button));
  const { menu, list } = menuOf();
  menu.hidden = true;
  const page = document.createElement('div');
  page.className = [
    'page',
    settings.isPills ? 'pills' : 'line',
    settings.isVertical ? 'vertical' : 'horizontal',
  ].join(' ');
  page.append(bar, menu);
  document.body.replaceChildren(page);
  const form = await formAround();
  const ownSection = form && (await ownItem(form))?.getParent();
  if (!form || !ownSection) {
    // Without its own form nothing can be hidden, so everything stays visible.
    return;
  }
  const state = new TabList(form, ownSection, settings.tabs);

  const fit = () => {
    for (const { button } of tabs) {
      button.hidden = false;
    }
    const gap = parseFloat(getComputedStyle(bar).columnGap) || 0;
    const widths = tabs.map(({ button }) => button.getBoundingClientRect().width + gap);
    const fitting = fittingTabs(
      settings.isVertical ? widths.map(() => 0) : widths,
      state.selected,
      page.clientWidth + gap,
      MENU,
    );
    const rest = tabs.map((tab, place) => ({ ...tab, place }));
    const hidden = rest.filter(({ place }) => !fitting.has(place));
    for (const { button } of hidden) {
      button.hidden = true;
    }
    menu.hidden = hidden.length === 0;
    menu.classList.toggle(
      'incomplete',
      hidden.some(({ place }) => state.isIncomplete(place)),
    );
    const empty = new Option('', '', true, true);
    empty.hidden = true;
    list.replaceChildren(
      empty,
      ...hidden.map(
        ({ title, place }) =>
          new Option(state.isIncomplete(place) ? `${title} *` : title, String(place)),
      ),
    );
  };

  const show = () => {
    tabs.forEach(({ button }, place) => {
      const isSelected = place === state.selected;
      button.setAttribute('aria-selected', String(isSelected));
      button.tabIndex = isSelected ? 0 : -1;
      button.classList.toggle('incomplete', !isSelected && state.isIncomplete(place));
    });
    fit();
  };

  tabs.forEach(({ button }, place) => {
    button.addEventListener('click', () => {
      state.select(place);
      show();
    });
    button.addEventListener('keydown', ({ key }) => {
      const move = MOVES.get(key);
      if (move) {
        const visible = tabs.map((tab) => tab.button).filter((item) => !item.hidden);
        visible[(visible.indexOf(button) + move + visible.length) % visible.length].focus();
      }
    });
  });
  list.addEventListener('change', () => {
    state.select(Number(list.value));
    show();
  });
  new ResizeObserver(fit).observe(page);
  const checkSave = (event: Parameters<TabList['checkSave']>[0]) => {
    state.checkSave(event);
    show();
  };
  form.data.entity.addOnSave(checkSave);
  window.addEventListener('pagehide', () => {
    form.data.entity.removeOnSave(checkSave);
    state.release();
  });
  followColumns(form, () => {
    state.update();
    show();
  });
}

start().catch((error: unknown) => {
  document.body.textContent = `Tab List: ${messageOf(error)}`;
});
void applyTheme();
