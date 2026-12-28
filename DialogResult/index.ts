import { currentLinkId, sendAnswer } from '../core/dialog-link';
import { required } from '../core/inputs';
import { OperationError } from '../core/operation-error';
import { RequestControl } from '../core/request-control';
import { IInputs } from './generated/ManifestTypes';

export class DialogResult extends RequestControl<IInputs, object> {
  private readonly linkId = currentLinkId();

  protected emptyData() {
    return {};
  }

  protected isAvailable(): boolean {
    return this.linkId !== undefined;
  }

  protected async execute(inputs: IInputs) {
    const answer = inputs.ResultText.raw;
    required(answer, 'ResultText');
    if (!this.linkId || !(await sendAnswer(this.linkId, answer ?? ''))) {
      throw new OperationError(
        'CAPABILITY_UNAVAILABLE',
        'This page was not opened as a custom page by Page Dialog, so nobody receives the answer.',
      );
    }
    return {};
  }
}
