// What Accordion and Tab List share: they hide parts of the form.
import { HostColumn, HostForm, HostItem, HostSection } from '../core/host/host-form';

/** The choice of the user counts for every record of the table, until the browser tab is closed. */
export const blockKey = (block: string, form: HostForm, names: string[]): string =>
  `mdt-${block}:${form.data.entity.getEntityName()}:${names.join(',')}`;

const isEmpty = (value: unknown) =>
  value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length);

const isMissing = (column: HostColumn | null | undefined) =>
  !!column && column.getRequiredLevel() === 'required' && isEmpty(column.getValue());

/** Power Apps does not check a required column when all its fields are hidden, so a block has to. */
export const missingField = (parts: Part[]): HostItem | undefined =>
  parts.flatMap((part) => part.items()).find((item) => isMissing(item.getAttribute?.()));

/** Something that a block shows and hides. */
export interface Part {
  show(): void;
  hide(): void;
  /** The block stops. The next start must see what the rules on the form hide. */
  release(): void;
  /** What the user can fill in when the block shows it. */
  items(): HostItem[];
}

/** One field in the section of the block. When a rule hides it, it stays hidden. */
export function fieldPart(item: HostItem): Part {
  let isHiddenHere = false;
  const show = () => {
    if (isHiddenHere) {
      isHiddenHere = false;
      item.setVisible(true);
    }
  };
  return {
    show,
    release: show,
    hide: () => {
      if (item.getVisible()) {
        isHiddenHere = true;
        item.setVisible(false);
      }
    },
    items: () => (isHiddenHere || item.getVisible() ? [item] : []),
  };
}

/** Another section. A rule that hides it, also hides the section of the block. */
export const sectionPart = (section: HostSection): Part => ({
  show: () => {
    section.setVisible(true);
  },
  hide: () => {
    section.setVisible(false);
  },
  release: () => undefined,
  items: () => section.controls.get(),
});
