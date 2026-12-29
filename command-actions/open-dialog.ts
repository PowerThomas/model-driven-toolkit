import { resolvePlatform } from '../core/host/platform-access';
import { isGuid } from '../core/inputs';
import { toOperationError, unavailable } from '../core/operation-error';
import { SettingError, withoutNote } from '../core/parameters';
import { CommandContext, commandContext, UserMessage } from './command-context';
import { dialogSize } from './dialog-size';

/**
 * The app reports success at once for a page that does not exist or is not in the app, and shows
 * nothing. Nobody can close a dialog this fast, so a shorter time means that it never opened.
 */
const NOT_OPENED = 250;

const AFTER_CLOSE = ['refresh', 'list', 'nothing'];

type DialogPage = { pageType: 'custom'; name: string } | { pageType: 'generative'; pageId: string };

/** A custom page has a logical name and a generative page has an ID, so the value tells which one. */
function dialogPage(page: string): DialogPage {
  if (isGuid(page)) {
    return { pageType: 'generative', pageId: page };
  }
  if (/^\w+$/.test(page)) {
    return { pageType: 'custom', name: page };
  }
  throw new SettingError(
    'the second parameter must be the logical name of a custom page, for example "contoso_approve_ab12c", or the ID of a generative page.',
  );
}

/** The extra value for a generative page, which takes an object. */
function jsonObject(value: string): object {
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed === 'object' && parsed && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // It is plain text.
  }
  return { value };
}

/**
 * A custom page only receives a record ID and a table name, so the extra value follows the ID
 * after a comma. Without an extra value the ID stays as it is.
 */
function pageRecord(page: DialogPage, recordId: string | undefined, extra: string) {
  if (!extra) {
    return recordId ? { recordId } : {};
  }
  return page.pageType === 'custom'
    ? { recordId: `${recordId ?? ''},${extra}` }
    : { ...(recordId && { recordId }), data: jsonObject(extra) };
}

function readSettings(parameters: unknown[]) {
  const [pageName = '', title = '', size = '', afterClose = '', extra = ''] =
    parameters.map(withoutNote);
  if (afterClose && !AFTER_CLOSE.includes(afterClose)) {
    throw new SettingError(`"${afterClose}" must be "refresh", "list" or "nothing".`);
  }
  return {
    page: dialogPage(pageName),
    title,
    size: dialogSize(size),
    afterClose: afterClose || 'refresh',
    extra,
  };
}

async function openDialog(position: 1 | 2, control: unknown, parameters: unknown[]) {
  const { navigateTo } = resolvePlatform({});
  if (!navigateTo) {
    throw unavailable('Opening a dialog');
  }
  const context: CommandContext = commandContext(control);
  const { page, title, size, afterClose, extra } = readSettings(parameters);
  const record = await context.prepareRecord();
  if (!record) {
    return;
  }
  const opened = performance.now();
  await navigateTo(
    { ...page, entityName: context.tableName, ...pageRecord(page, record.recordId, extra) },
    { target: 2, position, ...(title && { title }), ...size },
  );
  if (performance.now() - opened < NOT_OPENED) {
    throw new SettingError(
      `the page "${page.pageType === 'custom' ? page.name : page.pageId}" did not open. Check that its name is right and that the page is in this app.`,
    );
  }
  if (afterClose === 'refresh') {
    await context.refresh();
  } else if (afterClose === 'list') {
    await navigateTo({ pageType: 'entitylist', entityName: context.tableName });
  }
}

/** Shows a mistake to the person who clicked, because nobody looks in the console. */
async function run(action: string, open: () => Promise<void>): Promise<void> {
  try {
    await open();
  } catch (error) {
    const { openAlertDialog, openErrorDialog } = resolvePlatform({});
    if (error instanceof UserMessage) {
      await openAlertDialog?.({ title: '', text: error.message });
      return;
    }
    const message = `Command Actions, ${action}: ${toOperationError(error).message}`;
    console.error(message);
    await openErrorDialog?.({ message });
  }
}

/** Opens a page in a dialog in the middle, with the current or selected record. */
export function openCenterDialog(control: unknown, ...parameters: unknown[]): Promise<void> {
  return run('openCenterDialog', () => openDialog(1, control, parameters));
}

/** Opens a page in a dialog on the right side, with the current or selected record. */
export function openSideDialog(control: unknown, ...parameters: unknown[]): Promise<void> {
  return run('openSideDialog', () => openDialog(2, control, parameters));
}
