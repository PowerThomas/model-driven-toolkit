import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { SidePaneManager } from '../SidePaneManager';
import { mount, setClientApi, tick } from './helpers';

const INPUTS = {
  RequestId: '',
  Operation: 'open',
  PaneId: 'details',
  PageType: 'custom',
  PageName: 'contoso_details',
  TableName: '',
  RecordId: '',
  FormId: '',
  ViewId: '',
  DashboardId: '',
  WebResourceData: '',
  Title: 'Details',
  PaneIcon: '',
  PaneWidth: 400,
  CanClose: true,
  SelectOnOpen: true,
  HideHeader: false,
  AlwaysRender: false,
  Badge: 'unchanged',
  BadgeCount: 0,
  KeepBadgeOnSelect: false,
};

class FakePane {
  public badge: number | boolean | undefined;
  public pages: unknown[] = [];
  public constructor(
    private readonly area: FakePaneArea,
    public readonly paneId: string,
    public title: string,
    public width: number,
  ) {}
  public navigate(page: unknown) {
    if (this.area.failNavigation) {
      return Promise.reject(new Error('Page not found'));
    }
    this.pages.push(page);
    return Promise.resolve();
  }
  public select() {
    this.area.selected = this;
  }
  public close() {
    if (this.area.closesLater) {
      setTimeout(() => {
        this.remove();
      }, 10);
    } else {
      this.remove();
    }
  }
  private remove() {
    this.area.panes = this.area.panes.filter((pane) => pane !== this);
    this.area.selected = this.area.panes[0];
  }
}

class FakePaneArea {
  public state = 1;
  public panes: FakePane[] = [];
  public selected: FakePane | undefined;
  public failNavigation = false;
  public closesLater = false;
  public createPane(options: { paneId?: string; title: string; width: number }) {
    const pane = new FakePane(this, options.paneId ?? 'generated', options.title, options.width);
    this.panes.push(pane);
    this.selected = pane;
    return Promise.resolve(pane);
  }
  public getPane(paneId: string) {
    return this.panes.find((pane) => pane.paneId === paneId);
  }
  public getAllPanes() {
    return this.panes;
  }
  public getSelectedPane() {
    return this.selected;
  }
}

function setup() {
  const area = new FakePaneArea();
  setClientApi({ App: { sidePanes: area } });
  return { area, host: mount(new SidePaneManager(), INPUTS) };
}

afterEach(() => {
  setClientApi(undefined);
});

test('opening twice with the same ID reuses the pane', async () => {
  const { area, host } = setup();
  await host.update({ RequestId: '1' });
  await host.update({ RequestId: '2', PaneId: 'other' });
  await host.update({ RequestId: '3' });
  assert.equal(area.panes.length, 2);
  assert.equal(area.panes[0].pages.length, 2);
  assert.equal(host.outputs().ResultPaneId, 'details');
  assert.equal(host.outputs().OpenPaneIds, 'details;other');
  assert.equal(host.outputs().SelectedPaneId, 'details');
});

test('a reused pane gets the new title and width, and keeps them when they are blank', async () => {
  const { area, host } = setup();
  await host.update({ RequestId: '1', Title: 'First', PaneWidth: 400 });
  await host.update({ RequestId: '2', Title: 'Second', PaneWidth: 500 });
  assert.equal(area.panes[0].title, 'Second');
  assert.equal(area.panes[0].width, 500);
  await host.update({ RequestId: '3', Title: '', PaneWidth: 0 });
  assert.equal(area.panes[0].title, 'Second');
  assert.equal(area.panes[0].width, 500);
});

test('a blank ID creates a pane and returns the generated ID', async () => {
  const { host } = setup();
  await host.update({ RequestId: '1', PaneId: '' });
  assert.equal(host.outputs().ResultPaneId, 'generated');
});

test('a closed pane is not reported as open, although the app removes it later', async () => {
  const { area, host } = setup();
  await host.update({ RequestId: '1' });
  await host.update({ RequestId: '2', PaneId: 'other' });
  area.closesLater = true;
  await host.update({ RequestId: '3', PaneId: 'other', Operation: 'close' });
  assert.equal(host.outputs().CompletedRequestId, '2');
  await tick(100);
  assert.equal(host.outputs().CompletedRequestId, '3');
  assert.equal(host.outputs().OpenPaneIds, 'details');
});

test('update changes only what the maker filled in', async () => {
  const { area, host } = setup();
  await host.update({ RequestId: '1' });
  const update = { Operation: 'update', Title: '', PaneWidth: 0 };
  await host.update({ ...update, RequestId: '2', Badge: 'count', BadgeCount: 3 });
  assert.deepEqual(
    [area.panes[0].title, area.panes[0].width, area.panes[0].badge],
    ['Details', 400, 3],
  );
  await host.update({ ...update, RequestId: '3', Title: 'New' });
  assert.deepEqual([area.panes[0].title, area.panes[0].badge], ['New', 3]);
  await host.update({ ...update, RequestId: '4', Badge: 'none' });
  assert.equal(area.panes[0].badge, false);
});

test('select, close, collapse and expand', async () => {
  const { area, host } = setup();
  await host.update({ RequestId: '1' });
  await host.update({ RequestId: '2', PaneId: 'other' });
  await host.update({ RequestId: '3', Operation: 'select' });
  assert.equal(host.outputs().SelectedPaneId, 'details');
  await host.update({ RequestId: '4', Operation: 'close' });
  assert.equal(host.outputs().ResultPaneId, 'details');
  assert.equal(host.outputs().OpenPaneIds, 'other');
  await host.update({ RequestId: '5', Operation: 'collapse', PaneId: '' });
  assert.equal(area.state, 0);
  assert.equal(host.outputs().IsExpanded, false);
  await host.update({ RequestId: '6', Operation: 'expand', PaneId: '' });
  assert.equal(host.outputs().IsExpanded, true);
});

test('a missing pane and a failed page are reported without leftovers', async () => {
  const { area, host } = setup();
  await host.update({ RequestId: '1', Operation: 'close' });
  assert.equal(host.outputs().ErrorCode, 'PANE_NOT_FOUND');
  area.failNavigation = true;
  await host.update({ RequestId: '2' });
  assert.equal(host.outputs().ErrorCode, 'HOST_ERROR');
  assert.equal(area.panes.length, 0);
});
