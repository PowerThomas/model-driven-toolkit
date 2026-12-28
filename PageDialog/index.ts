import { openDialogLink } from '../core/dialog-link';
import { buildDialogOptions } from '../core/dialog-options';
import { Platform, RecordReference } from '../core/host/platform';
import { plainId } from '../core/inputs';
import { unavailable } from '../core/operation-error';
import { buildPageInput } from '../core/page-target';
import { RequestControl } from '../core/request-control';
import { IInputs } from './generated/ManifestTypes';

const NO_DATA = { ResultText: '', SavedRecordId: '', SavedRecordName: '', SavedRecordTable: '' };

function savedRecordData(result: unknown) {
  const saved = (result as { savedEntityReference?: RecordReference[] } | null | undefined)
    ?.savedEntityReference;
  const record = Array.isArray(saved) ? saved[0] : undefined;
  return {
    SavedRecordId: plainId(record?.id ?? ''),
    SavedRecordName: record?.name ?? '',
    SavedRecordTable: record?.entityType ?? '',
  };
}

/** The value of a generative page. Text stays as it is; anything else becomes JSON. */
function resultText(result: unknown): string {
  const value = (result as { returnValue?: unknown } | null | undefined)?.returnValue ?? '';
  return typeof value === 'string' ? value : JSON.stringify(value);
}

export class PageDialog extends RequestControl<IInputs, typeof NO_DATA> {
  protected emptyData() {
    return NO_DATA;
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
    const link = inputs.PageType.raw === 'custom' ? openDialogLink() : undefined;
    try {
      const result = await platform.navigateTo(page, options);
      return { ResultText: link?.answer() ?? resultText(result), ...savedRecordData(result) };
    } finally {
      link?.close();
    }
  }
}
