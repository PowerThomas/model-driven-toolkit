import { isNotImplemented } from '../operation-error';
import { HostForm, HostSettings } from './host-form';
import { NotificationArea, PaneCollection, Platform } from './platform';

/**
 * The only file that reaches outside the documented PCF API (central exception EXC-0001).
 *
 * The methods are documented Client API methods for model-driven apps; calling them from a PCF
 * control is not supported by Microsoft. If a platform update changes access, fix it here.
 *
 * Route order:
 * - Lookup, file, message and error: documented PCF API first, Client API only if PCF does not implement it.
 * - Lookup with a filter, search text or without recent records: Client API only. PCF does not
 *   document them, and a lookup that ignores its filter is worse than an error.
 * - Record Picker checks columns and views first, because the lookup window does not report a
 *   mistake: with an unknown view it keeps loading.
 * - Pages in a dialog: Client API first. The PCF method is undocumented and used only if it is absent.
 * - Command Actions run as a normal script in the app, where the Client API is supported.
 * - Quick create: Client API only. PCF documents openForm for model-driven apps, not for custom
 *   pages. A table without quick create would open a full form and leave the page, so Page Dialog
 *   checks the table first.
 * - Closing a dialog, side panes, progress and app notifications: Client API, because no PCF
 *   equivalent exists.
 * - Form Actions get the form from their event. Only the check of a column in another table, which
 *   Record Picker uses too, and the value in a row that the user chose are here.
 * - Form Blocks are web resources. They reach the form through the page around them, which is the
 *   route that Microsoft documents for this and keeps: parent.Xrm.Page.
 */
/** A column of a table, as the platform describes it. */
export interface TableColumn {
  AttributeTypeName: string;
  /** Only a choice has options, by number. */
  OptionSet?: Record<string, { text: string; value: number }> | null;
  /** The tables of a lookup. Not documented, and a customer or owner column does not have it. */
  Targets?: string[] | null;
  /** Not documented, so it can be missing. It is the only place that tells which options are hidden, and which
   * tables a customer column has. */
  attributeDescriptor?: {
    OptionSet?: { Value: number; IsHidden?: boolean }[] | null;
    Targets?: string[] | null;
  };
}

interface TableMetadata {
  Attributes: { get(name: string): TableColumn | null };
  IsQuickCreateEnabled?: boolean;
  PrimaryNameAttribute?: string;
}

interface ClientApi {
  Navigation?: Pick<
    Platform,
    'navigateTo' | 'navigateBack' | 'openForm' | 'openAlertDialog' | 'openErrorDialog' | 'openFile'
  >;
  Utility?: Pick<Platform, 'lookupObjects'> & {
    showProgressIndicator?: (message: string) => void;
    closeProgressIndicator?: () => void;
    getEntityMetadata?(table: string, columns: string[]): PromiseLike<TableMetadata>;
    getGlobalContext?(): { userSettings: { userId: string } };
  };
  App?: {
    sidePanes?: PaneCollection;
    addGlobalNotification?: NotificationArea['add'];
    clearGlobalNotification?: NotificationArea['clear'];
  };
  WebApi?: {
    retrieveRecord(table: string, id: string, query: string): PromiseLike<Record<string, unknown>>;
    retrieveMultipleRecords(
      table: string,
      query: string,
    ): PromiseLike<{ entities: { savedqueryid: string; returnedtypecode: string }[] }>;
  };
}

export interface HostContext {
  navigation?: Pick<Platform, 'navigateTo' | 'openAlertDialog' | 'openErrorDialog' | 'openFile'>;
  utils?: Pick<Platform, 'lookupObjects'>;
}

declare global {
  const Xrm: ClientApi | null | undefined;
}

function clientApi(): ClientApi {
  return typeof Xrm === 'undefined' ? {} : (Xrm ?? {});
}

type AsyncMethod<TArguments extends unknown[], TResult> = (
  ...args: TArguments
) => PromiseLike<TResult>;

/** Host methods depend on their owner object, so they must stay bound to it. */
function bind<TOwner, TArguments extends unknown[], TResult>(
  owner: TOwner | undefined,
  select: (owner: TOwner) => ((...args: TArguments) => TResult) | undefined,
): ((...args: TArguments) => TResult) | undefined {
  const method = owner && select(owner);
  return method && ((...args) => method.apply(owner, args));
}

/** Tries the fallback only if the first route is a stub, so nothing can open twice. */
function preferFirst<TArguments extends unknown[], TResult>(
  first: AsyncMethod<TArguments, TResult> | undefined,
  second: AsyncMethod<TArguments, TResult> | undefined,
): AsyncMethod<TArguments, TResult> | undefined {
  if (!first || !second) {
    return first ?? second;
  }
  return async (...args) => {
    try {
      return await first(...args);
    } catch (error) {
      if (isNotImplemented(error)) {
        return second(...args);
      }
      throw error;
    }
  };
}

function notificationArea(app: ClientApi['App']): NotificationArea | undefined {
  const add = bind(app, (api) => api.addGlobalNotification);
  const clear = bind(app, (api) => api.clearGlobalNotification);
  return add && clear && { add, clear };
}

export function resolvePlatform({ navigation, utils }: HostContext): Platform {
  const { Navigation, Utility, App } = clientApi();
  return {
    navigateTo:
      bind(Navigation, (api) => api.navigateTo) ?? bind(navigation, (api) => api.navigateTo),
    openForm: bind(Navigation, (api) => api.openForm),
    navigateBack: bind(Navigation, (api) => api.navigateBack),
    openAlertDialog: preferFirst(
      bind(navigation, (api) => api.openAlertDialog),
      bind(Navigation, (api) => api.openAlertDialog),
    ),
    openErrorDialog: preferFirst(
      bind(navigation, (api) => api.openErrorDialog),
      bind(Navigation, (api) => api.openErrorDialog),
    ),
    openFile: preferFirst(
      bind(navigation, (api) => api.openFile),
      bind(Navigation, (api) => api.openFile),
    ),
    lookupObjects: preferFirst(
      bind(utils, (api) => api.lookupObjects),
      bind(Utility, (api) => api.lookupObjects),
    ),
    lookupWithExtras: bind(Utility, (api) => api.lookupObjects),
    showProgress: bind(Utility, (api) => api.showProgressIndicator),
    closeProgress: bind(Utility, (api) => api.closeProgressIndicator),
    sidePanes: App?.sidePanes,
    notifications: notificationArea(App),
  };
}

/** Null means that the table has no such column. Undefined means that the platform cannot tell. */
export async function tableColumn(
  table: string,
  column: string,
): Promise<TableColumn | null | undefined> {
  try {
    const metadata = await clientApi().Utility?.getEntityMetadata?.(table, [column]);
    return metadata && (metadata.Attributes.get(column) ?? null);
  } catch {
    return undefined;
  }
}

/** Undefined means that the platform cannot tell. */
export async function hasQuickCreate(table: string): Promise<boolean | undefined> {
  try {
    return (await clientApi().Utility?.getEntityMetadata?.(table, []))?.IsQuickCreateEnabled;
  } catch {
    return undefined;
  }
}

/** The name of a record, or undefined when the user cannot read it. */
export async function recordName(table: string, id: string): Promise<string | undefined> {
  const { Utility, WebApi } = clientApi();
  try {
    const column = (await Utility?.getEntityMetadata?.(table, []))?.PrimaryNameAttribute;
    if (!column || !WebApi) {
      return undefined;
    }
    const record = await WebApi.retrieveRecord(table, id, `?$select=${column}`);
    const name = new Map(Object.entries(record)).get(column);
    return typeof name === 'string' ? name : '';
  } catch {
    return undefined;
  }
}

export interface RowValue {
  value: unknown;
  /** Only for a lookup column: the name and the table of the other row. */
  name: unknown;
  table: unknown;
}

/** One value of a row. It fails when the user may not read the row. */
export async function rowValue(table: string, id: string, column: string): Promise<RowValue> {
  const { WebApi } = clientApi();
  if (!WebApi) {
    throw new Error('The app does not give access to the data.');
  }
  const values = new Map(
    Object.entries(await WebApi.retrieveRecord(table, id, `?$select=${column}`)),
  );
  return {
    value: values.get(column) ?? null,
    name: values.get(`${column}@OData.Community.Display.V1.FormattedValue`),
    table: values.get(`${column}@Microsoft.Dynamics.CRM.lookuplogicalname`),
  };
}

export const currentUser = (): string | undefined =>
  clientApi().Utility?.getGlobalContext?.().userSettings.userId;

/** The table of every view that exists, by its id. Undefined means that the app cannot tell. */
export async function viewTables(ids: string[]): Promise<Map<string, string> | undefined> {
  const filter = ids.map((id) => `savedqueryid eq ${id}`).join(' or ');
  try {
    const found = await clientApi().WebApi?.retrieveMultipleRecords(
      'savedquery',
      `?$select=savedqueryid,returnedtypecode&$filter=${filter}`,
    );
    return (
      found &&
      new Map(
        found.entities.map((view) => [view.savedqueryid.toLowerCase(), view.returnedtypecode]),
      )
    );
  } catch {
    return undefined;
  }
}

type FormWindow = Window & {
  Xrm?: { Page?: HostForm; Utility?: { getGlobalContext?(): HostSettings } };
};

/** The form around a web resource. It is missing in the form designer. */
export function surroundingForm(): HostForm | undefined {
  const form = (window.parent as FormWindow).Xrm?.Page;
  return form?.data ? form : undefined;
}

export function surroundingSettings(): HostSettings | undefined {
  return (window.parent as FormWindow).Xrm?.Utility?.getGlobalContext?.();
}
