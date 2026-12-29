/** The part of the Client API that the rules on a form use. It comes from the event, never from a global. */
export interface FormColumn {
  getAttributeType(): string;
  getValue(): unknown;
  addOnChange(handler: () => void): void;
  /** Only choice and yes/no columns have options. */
  getOptions?(): { text: string; value: number }[];
}

export interface FormTab {
  getName(): string;
  setVisible(isVisible: boolean): void;
}

export interface FormContext {
  getAttribute(name: string): FormColumn | null;
  data: { addOnLoad(handler: () => void): void };
  ui: {
    tabs: { get(): FormTab[] };
    setFormNotification(message: string, level: string, id: string): boolean;
  };
}

export interface FormEvent {
  getFormContext(): FormContext;
}
