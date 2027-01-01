import { FormColumn } from '../form/form';

export interface HostColumn extends FormColumn {
  getName(): string;
  removeOnChange(handler: () => void): void;
  getRequiredLevel(): string;
  /** Only a number column has one. */
  getPrecision?(): number;
  controls: { get(): HostItem[] };
}

export interface HostSection {
  getName(): string;
  /** In the language of the user, also when the form does not show it. */
  getLabel(): string;
  getVisible(): boolean;
  setVisible(isVisible: boolean): void;
  controls: { get(): HostItem[] };
  /** The tab of the form. */
  getParent(): { setFocus(): void };
}

export interface HostItem {
  getName(): string;
  /** In the language of the user. */
  getLabel(): string;
  getControlType(): string;
  getVisible(): boolean;
  setVisible(isVisible: boolean): void;
  getParent(): HostSection | null;
  setFocus?(): void;
  /** Only a field of a column has one. */
  getAttribute?(): HostColumn | null;
  /** Only a web resource has a window. */
  getContentWindow?(): PromiseLike<unknown>;
}

export interface SaveEvent {
  getEventArgs(): { getSaveMode(): number; preventDefault(): void };
}

/** The form around a web resource. */
export interface HostForm {
  data: {
    entity: {
      getEntityName(): string;
      /** Empty on a new record. */
      getId(): string;
      addOnSave(handler: (event: SaveEvent) => void): void;
      removeOnSave(handler: (event: SaveEvent) => void): void;
    };
    addOnLoad(handler: () => void): void;
    removeOnLoad(handler: () => void): void;
  };
  ui: { tabs: { get(): { sections: { get(): HostSection[] } }[] } };
  getAttribute(): HostColumn[];
  getAttribute(name: string): HostColumn | null;
  getControl(): HostItem[];
}

export interface HostSettings {
  getCurrentAppSetting(name: string): unknown;
  getWebResourceUrl(name: string): string;
  userSettings: { languageId: number };
}
