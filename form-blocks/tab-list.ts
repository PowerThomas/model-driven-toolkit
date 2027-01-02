import { HostForm, HostSection, SaveEvent } from '../core/host/host-form';
import { SettingError } from '../core/parameters';
import { tabStorage } from '../core/tab-storage';
import { findSection, listOf } from '../core/form/sections';
import { blockKey, fieldPart, missingField, Part, sectionPart } from './hidden-parts';
import { ownLanguage } from '../core/languages';
import { languages, namesIn, split } from './block-text';

export interface TabSettings {
  title: string;
  /** The names of the columns or sections that this tab shows. */
  names: string[];
}

export interface TabListSettings {
  tabs: TabSettings[];
  isPills: boolean;
  isVertical: boolean;
}

const LOOKS: readonly string[] = ['pills', 'vertical'];

const EXAMPLE = 'For example: Address: contoso_street, contoso_city | Invoice: contoso_amount';

/** The save mode of the platform for saving by itself, while the user is typing. */
const AUTO_SAVE = 70;

function readTab(text: string): TabSettings {
  const colon = text.lastIndexOf(':');
  const title = text.slice(0, Math.max(colon, 0)).trim();
  const names = namesIn(text.slice(colon + 1));
  if (!title || names.length === 0) {
    throw new SettingError(
      `"${text}" must be a title, a colon and the names of columns or sections, or else pills or vertical. ${EXAMPLE}`,
    );
  }
  return { title, names };
}

/** Reads "Address: contoso_street | Invoice: contoso_amount | pills [1043] Adres | Factuur". */
export function readTabList(data: string, language: string): TabListSettings {
  const [main, ...others] = languages(data);
  const parts = split(main);
  const looks = parts.filter((part) => LOOKS.includes(part));
  const tabs = parts.filter((part) => !LOOKS.includes(part)).map(readTab);
  if (tabs.length < 2) {
    throw new SettingError(`add at least two tabs with a | between them. ${EXAMPLE}`);
  }
  const names = tabs.flatMap((tab) => tab.names);
  const twice = names.find((name, index) => names.indexOf(name) !== index);
  if (twice) {
    throw new SettingError(`"${twice}" is there twice. A column or section belongs to one tab.`);
  }
  const translated = new Map(split(ownLanguage(others, language) ?? '').entries());
  return {
    tabs: tabs.map((tab, index) => ({ ...tab, title: translated.get(index) || tab.title })),
    isPills: looks.includes('pills'),
    isVertical: looks.includes('vertical'),
  };
}

/** The tabs that fit next to each other. The selected tab always stays. The rest goes in a menu. */
export function fittingTabs(
  widths: number[],
  selected: number,
  available: number,
  menu: number,
): Set<number> {
  const places = widths.map((width, place) => ({ width, place }));
  if (widths.reduce((sum, width) => sum + width, 0) <= available) {
    return new Set(places.map(({ place }) => place));
  }
  let space = available - menu;
  const fitting = new Set<number>();
  for (const { width, place } of places.filter((tab) => tab.place === selected)) {
    space -= width;
    fitting.add(place);
  }
  for (const { width, place } of places.filter((tab) => tab.place !== selected)) {
    space -= width;
    if (space < 0) {
      break;
    }
    fitting.add(place);
  }
  return fitting;
}

/** The name of a column or another part in the section of the block, or else of another section. */
function partsOf(form: HostForm, ownSection: HostSection, name: string): Part[] {
  const items = ownSection.controls
    .get()
    .filter((item) => item.getName() === name || item.getAttribute?.()?.getName() === name);
  if (items.length > 0) {
    return items.map(fieldPart);
  }
  if (name === ownSection.getName()) {
    throw new SettingError(
      `the block is in the section "${name}", so it cannot hide it. Fill in the columns of that section, or put the block in its own section.`,
    );
  }
  const sections = form.ui.tabs.get().flatMap((tab) => tab.sections.get());
  if (!sections.some((section) => section.getName() === name)) {
    throw new SettingError(
      `"${name}" is not a column in the section of this block, and not the name of a section. The sections on this form are ${listOf(sections)}.`,
    );
  }
  return [sectionPart(findSection(form, name))];
}

/** Shows the parts of one tab, and hides the parts of the other tabs. */
export class TabList {
  private readonly tabs: Part[][];
  private readonly key: string;
  private place: number;

  constructor(
    form: HostForm,
    /** The section with the tabs. When a rule hides it, that rule decides about the rest too. */
    private readonly ownSection: HostSection,
    settings: TabSettings[],
  ) {
    this.tabs = settings.map((tab) => tab.names.flatMap((name) => partsOf(form, ownSection, name)));
    this.key = blockKey(
      'tab-list',
      form,
      settings.flatMap((tab) => tab.names),
    );
    const remembered = Number(tabStorage()?.getItem(this.key) ?? 0);
    this.place = remembered < this.tabs.length ? remembered : 0;
    this.apply();
  }

  get selected(): number {
    return this.place;
  }

  select(place: number): void {
    this.place = place;
    tabStorage()?.setItem(this.key, String(place));
    this.apply();
  }

  /** Whether a required column under a tab is empty. */
  isIncomplete(place: number): boolean {
    return this.tabs.some((parts, index) => index === place && !!missingField(parts));
  }

  /** After a change on the form. A rule can show the sections again. */
  update(): void {
    if (this.ownSection.getVisible()) {
      this.apply();
    }
  }

  /** Stops saving when a required column under another tab is empty, and goes to that tab. */
  checkSave(event: SaveEvent): void {
    const place = this.tabs.findIndex((_, index) => this.isIncomplete(index));
    if (place < 0 || place === this.place || !this.ownSection.getVisible()) {
      return;
    }
    const save = event.getEventArgs();
    save.preventDefault();
    if (save.getSaveMode() !== AUTO_SAVE) {
      this.select(place);
      // The user can be on another tab of the form.
      this.ownSection.getParent().setFocus();
      missingField(this.tabs.flat())?.setFocus?.();
    }
  }

  release(): void {
    for (const part of this.tabs.flat()) {
      part.release();
    }
  }

  private apply(): void {
    this.tabs.forEach((parts, index) => {
      for (const part of parts) {
        if (index === this.place) {
          part.show();
        } else {
          part.hide();
        }
      }
    });
  }
}
