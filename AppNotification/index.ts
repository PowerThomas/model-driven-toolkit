import { AppMessage, clearMessage, showMessage } from '../core/app-message';
import { Platform } from '../core/host/platform';
import { positive, required, text } from '../core/inputs';
import { invalid, toOperationError, unavailable } from '../core/operation-error';
import { buildPageInput, PageInput } from '../core/page-target';
import { RequestControl } from '../core/request-control';
import { IInputs } from './generated/ManifestTypes';

/** The page behind the action. The message can outlive this page, so it cannot be a formula. */
function actionPage(inputs: IInputs): PageInput {
  const pageName = text(inputs.PageName.raw);
  if (!pageName && !text(inputs.TableName.raw)) {
    throw invalid('ActionText needs a PageName, or a TableName and a RecordId.');
  }
  if (!pageName) {
    required(inputs.RecordId.raw, 'RecordId');
  }
  return buildPageInput({
    pageType: pageName ? 'custom' : 'entityrecord',
    pageName,
    tableName: inputs.TableName.raw,
    recordId: inputs.RecordId.raw,
  });
}

function createAction(inputs: IInputs, platform: Platform): AppMessage['action'] {
  const label = text(inputs.ActionText.raw);
  const unused = [inputs.PageName, inputs.TableName, inputs.RecordId].some(({ raw }) => text(raw));
  if (!label) {
    if (unused) {
      throw invalid('Fill in ActionText too, or leave PageName, TableName and RecordId blank.');
    }
    return undefined;
  }
  const page = actionPage(inputs);
  const { navigateTo, openErrorDialog } = platform;
  if (!navigateTo) {
    throw unavailable('Opening a page from a notification');
  }
  return {
    label,
    run: async () => {
      try {
        await navigateTo(page);
      } catch (error) {
        // The page with this control can be gone, so OnFailed cannot tell the user.
        await openErrorDialog?.({ message: toOperationError(error).message });
      }
    },
  };
}

export class AppNotification extends RequestControl<IInputs, object> {
  protected emptyData() {
    return {};
  }

  protected isAvailable({ notifications }: Platform): boolean {
    return notifications !== undefined;
  }

  protected async execute(inputs: IInputs, platform: Platform) {
    if (!platform.notifications) {
      throw unavailable('The notification area of the app');
    }
    if (inputs.Operation.raw === 'clear') {
      await clearMessage(platform.notifications);
      return {};
    }
    await showMessage(platform.notifications, {
      level: inputs.Level.raw,
      message: required(inputs.Message.raw, 'Message'),
      canClose: inputs.CanClose.raw,
      seconds: positive(inputs.SecondsVisible.raw, 'SecondsVisible'),
      action: createAction(inputs, platform),
    });
    return {};
  }
}
