import { PaneCollection, Platform } from '../core/host/platform';
import { positive, required, text } from '../core/inputs';
import { unavailable } from '../core/operation-error';
import { buildPageInput } from '../core/page-target';
import { RequestControl } from '../core/request-control';
import {
  badgeValue,
  closePane,
  describePanes,
  getPane,
  openPane,
  updatePane,
} from '../core/side-panes';
import { IInputs } from './generated/ManifestTypes';

const NO_PANES = { ResultPaneId: '', OpenPaneIds: '', SelectedPaneId: '', IsExpanded: false };

function open(inputs: IInputs, panes: PaneCollection) {
  const page = buildPageInput({
    pageType: inputs.PageType.raw,
    pageName: inputs.PageName.raw,
    tableName: inputs.TableName.raw,
    recordId: inputs.RecordId.raw,
    formId: inputs.FormId.raw,
    viewId: inputs.ViewId.raw,
    dashboardId: inputs.DashboardId.raw,
    data: inputs.WebResourceData.raw,
  });
  const options = {
    paneId: text(inputs.PaneId.raw),
    title: text(inputs.Title.raw),
    imageSrc: text(inputs.PaneIcon.raw),
    width: positive(inputs.PaneWidth.raw, 'PaneWidth'),
    canClose: inputs.CanClose.raw,
    isSelected: inputs.SelectOnOpen.raw,
    hideHeader: inputs.HideHeader.raw,
    alwaysRender: inputs.AlwaysRender.raw,
    keepBadgeOnSelect: inputs.KeepBadgeOnSelect.raw,
  };
  return openPane(panes, options, page, badgeValue(inputs.Badge.raw, inputs.BadgeCount.raw));
}

/** Handles the operations that act on one existing pane. */
async function change(inputs: IInputs, panes: PaneCollection): Promise<string> {
  const pane = getPane(panes, required(inputs.PaneId.raw, 'PaneId'));
  const paneId = pane.paneId;
  switch (inputs.Operation.raw) {
    case 'close':
      await closePane(panes, pane);
      break;
    case 'select':
      pane.select();
      break;
    default:
      updatePane(pane, {
        title: text(inputs.Title.raw),
        width: positive(inputs.PaneWidth.raw, 'PaneWidth'),
        badge: badgeValue(inputs.Badge.raw, inputs.BadgeCount.raw),
      });
  }
  return paneId;
}

async function perform(inputs: IInputs, panes: PaneCollection): Promise<string> {
  switch (inputs.Operation.raw) {
    case 'open':
      return (await open(inputs, panes)).paneId;
    case 'expand':
      panes.state = 1;
      return '';
    case 'collapse':
      panes.state = 0;
      return '';
    default:
      return change(inputs, panes);
  }
}

export class SidePaneManager extends RequestControl<IInputs, typeof NO_PANES> {
  protected emptyData() {
    return NO_PANES;
  }

  protected isAvailable(platform: Platform): boolean {
    return platform.sidePanes !== undefined;
  }

  protected async execute(inputs: IInputs, platform: Platform) {
    const panes = platform.sidePanes;
    if (!panes) {
      throw unavailable('The side pane area');
    }
    const ResultPaneId = await perform(inputs, panes);
    return { ResultPaneId, ...describePanes(panes) };
  }
}
