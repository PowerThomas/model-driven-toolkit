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

/** A custom page has a logical name and a generative page has an ID, so the value tells which one. */
function dialogPage(page: string) {
  if (isGuid(page)) {
    return { pageType: 'generative', pageId: page } as const;
  }
  if (/^\w+$/.test(page)) {
    return { pageType: 'custom', name: page } as const;
  }
  throw new SettingError(
    'the second parameter must be the logical name of a custom page, for example "contoso_approve_ab12c", or the ID of a generative page.',
  );
}

function readSettings(parameters: unknown[]) {
  const [pageName = '', title = '', size = '', afterClose = ''] = parameters.map(withoutNote);
  if (afterClose && !AFTER_CLOSE.includes(afterClose)) {
    throw new SettingError(`"${afterClose}" must be "refresh", "list" or "nothing".`);
  }
  return {
    page: dialogPage(pageName),
    title,
    size: dialogSize(size),
    afterClose: afterClose || 'refresh',
  };
}

async function openDialog(position: 1 | 2, control: unknown, parameters: unknown[]) {
  const { navigateTo } = resolvePlatform({});
  if (!navigateTo) {
    throw unavailable('Opening a dialog');
  }
  const context: CommandContext = commandContext(control);
  const { page, title, size, afterClose } = readSettings(parameters);
  const record = await context.prepareRecord();
  if (!record) {
    return;
  }
  const opened = performance.now();
  await navigateTo(
    { ...page, entityName: context.tableName, ...record },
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
