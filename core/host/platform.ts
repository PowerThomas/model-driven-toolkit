import { DialogOptions } from '../dialog-options';
import { FilePayload } from '../file-content';
import { PageInput } from '../page-target';

export interface LookupOptions {
  allowMultiSelect: boolean;
  entityTypes: string[];
  defaultEntityType?: string;
  defaultViewId?: string;
  viewIds?: string[];
}

export interface LookupExtras {
  filters?: { entityLogicalName: string; filterXml: string }[];
  searchText?: string;
  /** Hides the records that the user opened last. */
  disableMru?: boolean;
}

export interface RecordReference {
  id: string;
  name?: string;
  entityType: string;
}

export interface PaneOptions {
  paneId?: string;
  title?: string;
  imageSrc?: string;
  width?: number;
  canClose?: boolean;
  isSelected?: boolean;
  hideHeader?: boolean;
  alwaysRender?: boolean;
  keepBadgeOnSelect?: boolean;
}

export interface Pane {
  readonly paneId: string;
  title?: string;
  width?: number;
  badge?: number | boolean;
  navigate(page: PageInput): PromiseLike<unknown>;
  select(): void;
  close(): void;
}

export interface PaneCollection {
  /** 0 is collapsed, 1 is expanded. */
  state: number;
  createPane(options: PaneOptions): PromiseLike<Pane>;
  getPane(paneId: string): Pane | null | undefined;
  getAllPanes(): { forEach(callback: (pane: Pane) => void): void };
  getSelectedPane(): Pane | null | undefined;
}

/** The message bar at the top of the app. */
export interface NotificationArea {
  /** Gives the id of the message. */
  add(notification: {
    type: 2;
    level: 1 | 2 | 3 | 4;
    message: string;
    showCloseButton: boolean;
    action?: { actionLabel: string; eventHandler: () => void };
  }): PromiseLike<string>;
  clear(id: string): PromiseLike<unknown>;
}

/** Everything the controls need from the app. A missing member means: not available here. */
export interface Platform {
  navigateTo?: (page: PageInput, options?: DialogOptions) => PromiseLike<unknown>;
  /** Opens a quick create form. It resolves with all saved records, or with null after Cancel. */
  openForm?: (
    form: { entityName: string; useQuickCreateForm: true; createFromEntity?: RecordReference },
    values?: object,
  ) => PromiseLike<unknown>;
  /** Closes the dialog that the page is in. */
  navigateBack?: () => PromiseLike<unknown>;
  /** A message with one button. */
  openAlertDialog?: (
    alert: { title?: string; text: string; confirmButtonLabel?: string },
    options?: { width: number },
  ) => PromiseLike<unknown>;
  /** The error message of the app, with a red icon. */
  openErrorDialog?: (error: { message: string; details?: string }) => PromiseLike<unknown>;
  lookupObjects?: (options: LookupOptions) => PromiseLike<RecordReference[] | null | undefined>;
  /** Only the Client API documents these extras, so there is no second route. */
  lookupWithExtras?: (
    options: LookupOptions & LookupExtras,
  ) => PromiseLike<RecordReference[] | null | undefined>;
  openFile?: (file: FilePayload, options: { openMode: 1 | 2 }) => PromiseLike<unknown>;
  showProgress?: (message: string) => void;
  closeProgress?: () => void;
  sidePanes?: PaneCollection;
  notifications?: NotificationArea;
}
