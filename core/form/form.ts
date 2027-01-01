/** The form types of a new record: create and quick create. */
export const NEW_RECORD: ReadonlySet<number> = new Set([1, 5]);

/** The part of the Client API that the rules on a form use. It comes from the event, never from a global. */
export interface FormColumn {
  getAttributeType(): string;
  getValue(): unknown;
  addOnChange(handler: () => void): void;
  /** Only choice and yes/no columns have options. */
  getOptions?(): { text: string; value: number }[];
}

/** A column that a rule can fill in. A column can be on the form more than once. */
export interface EditableColumn extends FormColumn {
  getName(): string;
  /** Whether the value differs from what is saved. */
  getIsDirty(): boolean;
  setValue(value: unknown): void;
  /** What column security allows this user. */
  getUserPrivilege(): { canRead: boolean; canUpdate: boolean; canCreate: boolean };
  fireOnChange(): void;
  getRequiredLevel(): string;
  setRequiredLevel(level: string): void;
  controls: { get(): FormField[] };
  getMaxLength?(): number;
  getMin?(): number;
  getMax?(): number;
}

export interface FormOption {
  text: string;
  value: number;
}

/** The section of a field. A field in the header has no tab. */
export interface FormPlace {
  getName(): string;
  getVisible?(): boolean;
  getParent?(): { getVisible(): boolean; getDisplayState(): string } | null;
}

export interface FormField {
  getName(): string;
  getVisible(): boolean;
  /** Also opens the tab of the field. */
  setFocus(): void;
  getDisabled(): boolean;
  setDisabled(isDisabled: boolean): void;
  getParent(): FormPlace | null;
  /** An error at the field. The form does not save while there is one. */
  setNotification?(message: string, id: string): boolean;
  clearNotification?(id: string): boolean;
  /** Only the field of a lookup column has tables and filters. */
  getEntityTypes?(): string[];
  addPreSearch?(handler: () => void): void;
  addCustomFilter?(filter: string, table: string): void;
  /** Only the field of a choice or choices column has options. */
  getOptions?(): FormOption[];
  addOption?(option: FormOption, index?: number): void;
  removeOption?(value: number): void;
}

export interface FormSection {
  getName(): string;
  setVisible(isVisible: boolean): void;
  controls: { get(): Partial<FormField & { getAttribute(): unknown }>[] };
}

export interface FormTab {
  getName(): string;
  setVisible(isVisible: boolean): void;
  sections: { get(): FormSection[] };
}

export interface FormStage {
  getId(): string;
  /** In the language of the user. */
  getName(): string;
}

/** The business process flow. */
export interface FormProcess {
  getActiveProcess(): { getStages(): { get(): FormStage[] } } | null;
  getActiveStage(): FormStage | null;
  /** Every process that this user can choose, with its ID. */
  getEnabledProcesses(callback: (processes: object) => void): void;
  addOnStageChange(handler: () => void): void;
  addOnProcessStatusChange(handler: () => void): void;
}

export interface SaveEvent {
  getEventArgs(): { getSaveMode(): number; preventDefault(): void; isDefaultPrevented(): boolean };
}

export interface FormContext {
  getAttribute(): EditableColumn[];
  getAttribute(name: string): EditableColumn | null;
  data: {
    addOnLoad(handler: () => void): void;
    entity: { getEntityName(): string; addOnSave(handler: (event: SaveEvent) => void): void };
    process?: FormProcess;
  };
  ui: {
    getFormType(): number;
    tabs: { get(): FormTab[] };
    setFormNotification(message: string, level: string, id: string): boolean;
  };
}

export interface FormEvent {
  getFormContext(): FormContext;
  /** On Change: the column. */
  getEventSource(): { getAttributeType?: unknown } | null;
  /** On Save: an object with the way of saving. */
  getEventArgs(): { getSaveMode?: unknown } | null;
  getContext(): { userSettings: { userId: string; userName: string; languageId: number } };
}
