import { currentLinkId, sendAnswer } from '../core/dialog-link';
import { Platform } from '../core/host/platform';
import { required } from '../core/inputs';
import { OperationError, unavailable } from '../core/operation-error';
import { RequestControl } from '../core/request-control';
import { IInputs } from './generated/ManifestTypes';

export class DialogResult extends RequestControl<IInputs, object> {
  private readonly linkId = currentLinkId();

  protected emptyData() {
    return {};
  }

  protected isAvailable(platform: Platform): boolean {
    return this.linkId !== undefined && platform.navigateBack !== undefined;
  }

  protected async execute(inputs: IInputs, platform: Platform) {
    const answer = inputs.ResultText.raw;
    required(answer, 'ResultText');
    if (!platform.navigateBack) {
      throw unavailable('Closing the dialog');
    }
    if (!this.linkId || !(await sendAnswer(this.linkId, answer ?? ''))) {
      throw new OperationError(
        'CAPABILITY_UNAVAILABLE',
        'This page was not opened as a custom page by Page Dialog, so nobody receives the answer.',
      );
    }
    // Power Fx Back() does not close a dialog that was opened without a record.
    await platform.navigateBack();
    return {};
  }
}
