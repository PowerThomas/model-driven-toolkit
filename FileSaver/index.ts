import { buildFile } from '../core/file-content';
import { Platform } from '../core/host/platform';
import { unavailable } from '../core/operation-error';
import { RequestControl } from '../core/request-control';
import { IInputs } from './generated/ManifestTypes';

export class FileSaver extends RequestControl<IInputs, object> {
  protected emptyData() {
    return {};
  }

  protected isAvailable(platform: Platform): boolean {
    return platform.openFile !== undefined;
  }

  protected async execute(inputs: IInputs, platform: Platform) {
    const file = buildFile(inputs.Content.raw, inputs.FileName.raw, inputs.MimeType.raw);
    if (!platform.openFile) {
      throw unavailable('Saving a file');
    }
    await platform.openFile(file, { openMode: inputs.Mode.raw === 'open' ? 1 : 2 });
    return {};
  }
}
