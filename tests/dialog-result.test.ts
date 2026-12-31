import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { currentLinkId, openDialogLink, sendAnswer } from '../core/dialog-link';
import { DialogResult } from '../DialogResult';
import { PageDialog } from '../PageDialog';
import { mount, setClientApi, tick } from './helpers';

const DIALOG = {
  RequestId: '',
  PageType: 'custom',
  PageName: 'contoso_approval',
  TableName: '',
  RecordId: '',
  FormId: '',
  WebResourceData: '',
  OpenAs: 'center',
  Title: '',
  DialogWidth: 0,
  DialogWidthUnit: 'px',
  DialogHeight: 0,
  DialogHeightUnit: 'px',
  DefaultValues: '',
  ParentTableName: '',
  ParentRecordId: '',
  TabName: '',
};
const ANSWER = { RequestId: '', ResultText: '' };

// Node has no window, so give the page the one window event that the link listens to.
const pageEvents = new EventTarget();
Object.assign(globalThis, {
  addEventListener: pageEvents.addEventListener.bind(pageEvents),
  removeEventListener: pageEvents.removeEventListener.bind(pageEvents),
});

/** Session storage of one browser tab. */
function setTab(values = new Map<string, string>()): Map<string, string> {
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
  Object.defineProperty(globalThis, 'sessionStorage', {
    get: () => storage,
    configurable: true,
  });
  return values;
}

function openDialogHost(): ((value?: unknown) => void)[] {
  const closers: ((value?: unknown) => void)[] = [];
  setClientApi({
    Navigation: {
      navigateTo: () => new Promise((resolve) => closers.push(resolve)),
      navigateBack: () => {
        closers[closers.length - 1]();
        return Promise.resolve();
      },
    },
  });
  return closers;
}

beforeEach(() => {
  setTab();
});

afterEach(() => {
  setClientApi(undefined);
  Reflect.deleteProperty(globalThis, 'sessionStorage');
});

test('a custom page returns an answer to the page that opened it', async () => {
  const closers = openDialogHost();
  const opener = mount(new PageDialog(), DIALOG);
  await opener.update({ RequestId: 'one' });
  const page = mount(new DialogResult(), ANSWER);
  assert.equal(page.outputs().IsAvailable, true);

  await page.update({ RequestId: 'send', ResultText: ' {"action":"approved"} ' });
  await tick(50);
  assert.equal(closers.length, 1);
  assert.equal(page.log[0].event, 'OnCompleted');
  assert.equal(opener.log[0].event, 'OnCompleted');
  assert.equal(opener.log[0].outputs.ResultText, ' {"action":"approved"} ');
});

test('closing the next dialog without an answer leaves the result blank', async () => {
  const closers = openDialogHost();
  const opener = mount(new PageDialog(), DIALOG);
  await opener.update({ RequestId: 'one' });
  await mount(new DialogResult(), ANSWER).update({ RequestId: 'send', ResultText: 'yes' });
  await tick(50);
  await opener.update({ RequestId: 'two' });
  closers[1]();
  await tick();
  assert.deepEqual(
    opener.log.map(({ outputs }) => outputs.ResultText),
    ['yes', ''],
  );
});

test('the link is removed when the dialog closes or fails to open', async () => {
  const values = setTab();
  const closers = openDialogHost();
  const opener = mount(new PageDialog(), DIALOG);
  await opener.update({ RequestId: 'one' });
  assert.equal(values.size, 1);
  closers[0]();
  await tick();
  assert.equal(values.size, 0);

  setClientApi({ Navigation: { navigateTo: () => Promise.reject(new Error('Refused')) } });
  await opener.update({ RequestId: 'two' });
  assert.equal(opener.outputs().ErrorCode, 'HOST_ERROR');
  assert.equal(values.size, 0);
});

test('other tabs and nested dialogs keep their own answers', async () => {
  const outer = openDialogLink();
  const outerId = currentLinkId() ?? '';
  const nested = openDialogLink();
  const nestedId = currentLinkId() ?? '';
  setTab();
  const otherTab = openDialogLink();

  assert.equal(await sendAnswer(nestedId, 'nested'), true);
  assert.equal(await sendAnswer(outerId, 'outer'), true);
  assert.deepEqual([outer.answer(), nested.answer(), otherTab.answer()], ['outer', 'nested', '']);
  outer.close();
  nested.close();
  otherTab.close();
});

test('closing a nested dialog restores the link of the dialog below it', () => {
  const outer = openDialogLink();
  const outerId = currentLinkId();
  openDialogLink().close();
  assert.equal(currentLinkId(), outerId);
  outer.close();
  assert.equal(currentLinkId(), undefined);
});

test('an answer that nobody receives is reported', async () => {
  const link = openDialogLink();
  const id = currentLinkId() ?? '';
  link.close();
  assert.equal(await sendAnswer(id, 'late', 20), false);

  const page = mount(new DialogResult(), ANSWER);
  assert.equal(page.outputs().IsAvailable, false);
  await page.update({ RequestId: 'send', ResultText: 'yes' });
  assert.equal(page.log[0].event, 'OnFailed');
  assert.equal(page.log[0].outputs.ErrorCode, 'CAPABILITY_UNAVAILABLE');
});

test('the dialog stays open when nobody received the answer', async () => {
  let closed = 0;
  setClientApi({
    Navigation: {
      navigateBack: () => {
        closed += 1;
        return Promise.resolve();
      },
    },
  });
  setTab(new Map([['powerthomas.dialog-link', 'unknown']]));
  const page = mount(new DialogResult(), ANSWER);
  await page.update({ RequestId: 'send', ResultText: 'yes' });
  await tick(2100);
  assert.equal(page.log[0].outputs.ErrorCode, 'CAPABILITY_UNAVAILABLE');
  assert.equal(closed, 0);
});

test('a browser refresh removes the link', () => {
  const link = openDialogLink();
  pageEvents.dispatchEvent(new Event('pagehide'));
  assert.equal(currentLinkId(), undefined);
  link.close();
});

test('a blank answer is refused, because it looks like a closed dialog', async () => {
  openDialogHost();
  const page = mount(new DialogResult(), ANSWER);
  await page.update({ RequestId: 'send', ResultText: ' ' });
  assert.equal(page.log[0].outputs.ErrorCode, 'INVALID_REQUEST');
});

test('a dialog still opens when the browser blocks storage', async () => {
  Object.defineProperty(globalThis, 'sessionStorage', {
    get: () => {
      throw new Error('Blocked');
    },
    configurable: true,
  });
  const closers = openDialogHost();
  const opener = mount(new PageDialog(), DIALOG);
  await opener.update({ RequestId: 'one' });
  closers[0]();
  await tick();
  assert.equal(opener.log[0].event, 'OnCompleted');
  assert.equal(opener.log[0].outputs.ResultText, '');
});
