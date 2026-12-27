import { buildDialogOptions } from '../core/dialog-options';
import { Platform, RecordReference } from '../core/host/platform';
import { plainId } from '../core/inputs';
import { unavailable } from '../core/operation-error';
import { buildPageInput } from '../core/page-target';
import { RequestControl } from '../core/request-control';
import { IInputs } from './generated/ManifestTypes';

const NO_RECORD = { SavedRecordId: '', SavedRecordName: '', SavedRecordTable: '' };

function savedRecord(result: unknown): RecordReference | undefined {
  const saved = (result as { savedEntityReference?: RecordReference[] } | null | undefined)
    ?.savedEntityReference;
  return Array.isArray(saved) ? saved[0] : undefined;
}

export class PageDialog extends RequestControl<IInputs, typeof NO_RECORD> {
  protected emptyData() {
    return NO_RECORD;
  }

  protected isAvailable(platform: Platform): boolean {
    return platform.navigateTo !== undefined;
  }

  protected async execute(inputs: IInputs, platform: Platform) {
    const page = buildPageInput({
      pageType: inputs.PageType.raw,
      pageName: inputs.PageName.raw,
      tableName: inputs.TableName.raw,
      recordId: inputs.RecordId.raw,
      formId: inputs.FormId.raw,
      data: inputs.WebResourceData.raw,
    });
    const options = buildDialogOptions({
      openAs: inputs.OpenAs.raw,
      title: inputs.Title.raw,
      width: inputs.DialogWidth.raw,
      widthUnit: inputs.DialogWidthUnit.raw,
      height: inputs.DialogHeight.raw,
      heightUnit: inputs.DialogHeightUnit.raw,
    });
    if (!platform.navigateTo) {
      throw unavailable('Opening a page dialog');
    }
    const record = savedRecord(await platform.navigateTo(page, options));
    return {
      SavedRecordId: plainId(record?.id ?? ''),
      SavedRecordName: record?.name ?? '',
      SavedRecordTable: record?.entityType ?? '',
    };
  }
}
