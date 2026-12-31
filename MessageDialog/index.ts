import { Platform } from '../core/host/platform';
import { positive, required, text } from '../core/inputs';
import { invalid, unavailable } from '../core/operation-error';
import { RequestControl } from '../core/request-control';
import { IInputs } from './generated/ManifestTypes';

/** A property that has no effect would be silent, so it is a mistake. */
function checkUse(inputs: IInputs): void {
  const isError = inputs.DialogType.raw === 'error';
  const unused: [string, string | number | null | undefined][] = isError
    ? [
        ['Title', text(inputs.Title.raw)],
        ['ButtonText', text(inputs.ButtonText.raw)],
        ['DialogWidth', inputs.DialogWidth.raw],
      ]
    : [['Details', text(inputs.Details.raw)]];
  for (const [property, value] of unused) {
    if (value) {
      throw invalid(
        `${property} only works with DialogType ${isError ? 'Message' : 'Error'}. Leave it blank.`,
      );
    }
  }
}

async function showMessage(inputs: IInputs, { openAlertDialog }: Platform): Promise<void> {
  const message = required(inputs.Message.raw, 'Message');
  const title = text(inputs.Title.raw);
  const label = text(inputs.ButtonText.raw);
  const width = positive(inputs.DialogWidth.raw, 'DialogWidth');
  if (!openAlertDialog) {
    throw unavailable('Opening a message dialog');
  }
  await openAlertDialog(
    { text: message, ...(title && { title }), ...(label && { confirmButtonLabel: label }) },
    width ? { width } : undefined,
  );
}

async function showError(inputs: IInputs, { openErrorDialog }: Platform): Promise<void> {
  const message = required(inputs.Message.raw, 'Message');
  const details = text(inputs.Details.raw);
  if (!openErrorDialog) {
    throw unavailable('Opening an error dialog');
  }
  await openErrorDialog({ message, ...(details && { details }) });
}

export class MessageDialog extends RequestControl<IInputs, object> {
  protected emptyData() {
    return {};
  }

  protected isAvailable({ openAlertDialog, openErrorDialog }: Platform): boolean {
    return openAlertDialog !== undefined && openErrorDialog !== undefined;
  }

  protected async execute(inputs: IInputs, platform: Platform) {
    checkUse(inputs);
    await (inputs.DialogType.raw === 'error' ? showError : showMessage)(inputs, platform);
    return {};
  }
}
