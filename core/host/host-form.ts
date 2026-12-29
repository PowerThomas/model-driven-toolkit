import { FormColumn } from '../form/form';

export interface HostColumn extends FormColumn {
  removeOnChange(handler: () => void): void;
}

export interface HostItem {
  getControlType(): string;
  setVisible(isVisible: boolean): void;
  /** Only a web resource has a window. */
  getContentWindow?(): PromiseLike<unknown>;
}

/** The form around a web resource. */
export interface HostForm {
  data: {
    entity: {
      getEntityName(): string;
      /** Empty on a new record. */
      getId(): string;
    };
    addOnLoad(handler: () => void): void;
  };
  getAttribute(name: string): HostColumn | null;
  getControl(): HostItem[];
}

export interface HostSettings {
  getCurrentAppSetting(name: string): unknown;
  getWebResourceUrl(name: string): string;
  userSettings: { languageId: number };
}
