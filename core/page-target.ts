import { invalid } from './operation-error';
import { guid, logicalName, required, text, TextInput } from './inputs';

export type PageInput =
  | { pageType: 'custom'; name: string; entityName?: string; recordId?: string }
  | {
      pageType: 'entityrecord';
      entityName: string;
      entityId?: string;
      formId?: string;
      tabName?: string;
      data?: object;
      createFromEntity?: { entityType: string; id: string; name?: string };
    }
  | { pageType: 'entitylist'; entityName: string; viewId?: string }
  | { pageType: 'dashboard'; dashboardId?: string }
  | { pageType: 'webresource'; webresourceName: string; data?: string }
  | {
      pageType: 'generative';
      pageId: string;
      entityName?: string;
      recordId?: string;
      data?: object;
    };

export type PageType = PageInput['pageType'];

export interface PageFields {
  pageType: PageType;
  pageName?: TextInput;
  tableName?: TextInput;
  recordId?: TextInput;
  formId?: TextInput;
  tabName?: TextInput;
  viewId?: TextInput;
  dashboardId?: TextInput;
  data?: TextInput;
}

export function requiredTable(tableName: TextInput): string {
  required(tableName, 'TableName');
  return logicalName(tableName, 'TableName') ?? '';
}

function recordReference(fields: PageFields): { entityName?: string; recordId?: string } {
  const recordId = guid(fields.recordId, 'RecordId');
  const entityName = logicalName(fields.tableName, 'TableName');
  return { ...(entityName && { entityName }), ...(recordId && { recordId }) };
}

export function buildPageInput(fields: PageFields): PageInput {
  switch (fields.pageType) {
    case 'custom':
      return {
        pageType: 'custom',
        name: required(fields.pageName, 'PageName'),
        ...recordReference(fields),
      };
    case 'entityrecord': {
      const entityId = guid(fields.recordId, 'RecordId');
      const formId = guid(fields.formId, 'FormId');
      const tabName = text(fields.tabName);
      return {
        pageType: 'entityrecord',
        entityName: requiredTable(fields.tableName),
        ...(entityId && { entityId }),
        ...(formId && { formId }),
        ...(tabName && { tabName }),
      };
    }
    case 'webresource': {
      const data = text(fields.data);
      return {
        pageType: 'webresource',
        webresourceName: required(fields.pageName, 'PageName'),
        ...(data && { data }),
      };
    }
    case 'generative':
      return {
        pageType: 'generative',
        pageId: required(guid(fields.pageName, 'PageName'), 'PageName'),
        ...recordReference(fields),
      };
    default:
      return buildCollectionPage(fields);
  }
}

function buildCollectionPage(fields: PageFields): PageInput {
  switch (fields.pageType) {
    case 'entitylist': {
      const viewId = guid(fields.viewId, 'ViewId');
      return {
        pageType: 'entitylist',
        entityName: requiredTable(fields.tableName),
        ...(viewId && { viewId }),
      };
    }
    case 'dashboard': {
      const dashboardId = guid(fields.dashboardId, 'DashboardId');
      return { pageType: 'dashboard', ...(dashboardId && { dashboardId }) };
    }
    default:
      throw invalid('PageType is not supported.');
  }
}
