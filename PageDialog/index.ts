import { openDialogLink } from '../core/dialog-link';
import { buildDialogOptions } from '../core/dialog-options';
import { Platform, RecordReference } from '../core/host/platform';
import { plainId } from '../core/inputs';
import { unavailable } from '../core/operation-error';
import { buildPageInput, PageInput, PageType, requiredTable } from '../core/page-target';
import { RequestControl } from '../core/request-control';
import { IInputs } from './generated/ManifestTypes';
import { formDefaults, NewRecord, openQuickCreate, readNewRecord } from './new-record';

const NO_DATA = {
  ResultText: '',
  SavedRecordId: '',
  SavedRecordName: '',
  SavedRecordTable: '',
  SavedRecordIds: '',
};

/** A dialog saves one record. A quick create form can save more, with "Save & Create New". */
function savedRecordData(result: unknown) {
  const saved = (result as { savedEntityReference?: RecordReference[] | null } | null | undefined)
    ?.savedEntityReference;
  const records: readonly (RecordReference | undefined)[] = Array.isArray(saved) ? saved : [];
  const [first] = records;
  return {
    SavedRecordId: plainId(first?.id ?? ''),
    SavedRecordName: first?.name ?? '',
    SavedRecordTable: first?.entityType ?? '',
    SavedRecordIds: records.map((record) => plainId(record?.id ?? '')).join(';'),
  };
}

/** The value of a generative page. Text stays as it is; anything else becomes JSON. */
function resultText(result: unknown): string {
  const value = (result as { returnValue?: unknown } | null | undefined)?.returnValue ?? '';
  return typeof value === 'string' ? value : JSON.stringify(value);
}

async function withDefaults(page: PageInput, record: NewRecord): Promise<PageInput> {
  const hasDefaults = record.lines.length > 0 || record.parent !== undefined;
  if (page.pageType !== 'entityrecord' || !hasDefaults) {
    return page;
  }
  const { values, createFromEntity } = await formDefaults(page.entityName, record);
  return {
    ...page,
    ...(values && { data: values }),
    ...(createFromEntity && { createFromEntity }),
  };
}

export class PageDialog extends RequestControl<IInputs, typeof NO_DATA> {
  protected emptyData() {
    return NO_DATA;
  }

  protected isAvailable(platform: Platform): boolean {
    return platform.navigateTo !== undefined;
  }

  protected async execute(inputs: IInputs, platform: Platform) {
    const record = readNewRecord(inputs);
    if (inputs.PageType.raw === 'quickcreate') {
      const table = requiredTable(inputs.TableName.raw);
      const result = await openQuickCreate(platform, table, record);
      return { ...NO_DATA, ...savedRecordData(result) };
    }
    return this.openDialog(inputs, inputs.PageType.raw, record, platform);
  }

  private async openDialog(
    inputs: IInputs,
    pageType: PageType,
    record: NewRecord,
    { navigateTo }: Platform,
  ) {
    const target = buildPageInput({
      pageType,
      pageName: inputs.PageName.raw,
      tableName: inputs.TableName.raw,
      recordId: inputs.RecordId.raw,
      formId: inputs.FormId.raw,
      tabName: inputs.TabName.raw,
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
    if (!navigateTo) {
      throw unavailable('Opening a page dialog');
    }
    const page = await withDefaults(target, record);
    const link = pageType === 'custom' ? openDialogLink() : undefined;
    try {
      const result = await navigateTo(page, options);
      return { ResultText: link?.answer() ?? resultText(result), ...savedRecordData(result) };
    } finally {
      link?.close();
    }
  }
}
