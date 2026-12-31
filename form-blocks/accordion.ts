import { HostForm, HostItem, HostSection } from '../core/host/host-form';
import { SettingError } from '../core/parameters';
import { tabStorage } from '../core/tab-storage';
import { blockKey, fieldPart, missingField, Part } from './hidden-parts';
import { cleanLines } from './text';

/** Reads "open" or "closed". Without a parameter the section starts open. */
export function startsOpen(data: string): boolean {
  const state = cleanLines(data).toLowerCase();
  if (!['', 'open', 'closed'].includes(state)) {
    throw new SettingError(
      `"${state}" must be open or closed. The title is the label of the section.`,
    );
  }
  return state !== 'closed';
}

/**
 * Hides everything else in its own section. A field that a rule hides stays hidden. Power Apps does
 * not check a required column when all its fields are hidden, so a section stays open as long as a
 * required column in it is empty.
 */
export class Accordion {
  private readonly parts: Part[];
  private readonly key: string;
  private isOpen: boolean;

  constructor(form: HostForm, block: HostItem, section: HostSection, isOpen: boolean) {
    this.parts = section.controls
      .get()
      .filter((item) => item.getName() !== block.getName())
      .map(fieldPart);
    this.key = blockKey('accordion', form, [section.getName()]);
    const remembered = tabStorage()?.getItem(this.key);
    this.isOpen = remembered ? remembered === 'open' : isOpen;
    this.update();
  }

  get opened(): boolean {
    return this.isOpen;
  }

  /** The user selects the title. The choice counts for every record, until the tab is closed. */
  toggle(): void {
    const missing = this.isOpen ? missingField(this.parts) : undefined;
    if (missing) {
      missing.setFocus?.();
      return;
    }
    this.isOpen = !this.isOpen;
    tabStorage()?.setItem(this.key, this.isOpen ? 'open' : 'closed');
    this.apply();
  }

  /** After a change on the form. A rule can show a field again, or make a column required. */
  update(): void {
    this.isOpen ||= !!missingField(this.parts);
    this.apply();
  }

  release(): void {
    for (const part of this.parts) {
      part.release();
    }
  }

  private apply(): void {
    for (const part of this.parts) {
      if (this.isOpen) {
        part.show();
      } else {
        part.hide();
      }
    }
  }
}
