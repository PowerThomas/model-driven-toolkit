import { plainId } from '../core/inputs';
import { SettingError } from '../core/parameters';

/** Something that the user has to do first. It is not a mistake in the settings. */
export class UserMessage extends Error {}

/** The part of a form that Command Actions use. This is PrimaryControl on a form. */
interface FormControl {
  data: {
    entity: { getId(): string; getEntityName(): string };
    getIsDirty(): boolean;
    isValid(): boolean;
    save(): PromiseLike<unknown>;
    refresh(save: boolean): PromiseLike<unknown>;
  };
  ui: { refreshRibbon(): void };
}

/** The part of a view or subgrid that Command Actions use. This is SelectedControl. */
interface GridControl {
  getEntityName(): string;
  getGrid(): {
    getSelectedRows(): { get(): { data: { entity: { getId(): string } } }[] };
  };
  refresh(): void;
}

/** The place of the button, so an action works the same on a form, a view and a subgrid. */
export interface CommandContext {
  readonly tableName: string;
  /** The record for the page. Resolves with false when the user first has to fix the form. */
  prepareRecord(): Promise<{ recordId?: string } | false>;
  refresh(): Promise<void>;
}

function fromForm({ data, ui }: FormControl): CommandContext {
  const recordId = () => plainId(data.entity.getId());
  return {
    tableName: data.entity.getEntityName(),
    async prepareRecord() {
      if (data.getIsDirty() || !data.isValid() || !recordId()) {
        try {
          await data.save();
        } catch {
          // The form already shows what the user has to fix.
          return false;
        }
      }
      return recordId() ? { recordId: recordId() } : false;
    },
    async refresh() {
      await data.refresh(false);
      ui.refreshRibbon();
    },
  };
}

function fromGrid(grid: GridControl): CommandContext {
  return {
    tableName: grid.getEntityName(),
    prepareRecord() {
      const rows = grid.getGrid().getSelectedRows().get();
      if (rows.length > 1) {
        return Promise.reject(new UserMessage('Select one row and try again.'));
      }
      return Promise.resolve(
        rows.length === 1 ? { recordId: plainId(rows[0].data.entity.getId()) } : {},
      );
    },
    refresh() {
      grid.refresh();
      return Promise.resolve();
    },
  };
}

const isForm = (control: unknown): control is FormControl =>
  typeof (control as Partial<FormControl> | null)?.data?.entity === 'object';

const isGrid = (control: unknown): control is GridControl =>
  typeof (control as GridControl | null)?.getGrid === 'function';

export function commandContext(control: unknown): CommandContext {
  if (isForm(control)) {
    return fromForm(control);
  }
  if (isGrid(control)) {
    return fromGrid(control);
  }
  throw new SettingError(
    'the first parameter must be PrimaryControl on a form, or SelectedControl on a view or subgrid.',
  );
}
