import { required, text, TextInput } from './inputs';
import { invalid } from './operation-error';

export interface FilePayload {
  fileContent: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

const DATA_URI = /^data:([^;,]+)[^,]*;base64,/;

function decodedBytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : Number(base64.endsWith('='));
  return (base64.length / 4) * 3 - padding;
}

/**
 * Accepts plain base64, a data URI, or the quoted data URI that Power Fx returns from
 * JSON(file, JSONFormat.IncludeBinaryData), so makers do not have to clean the text first.
 */
export function buildFile(content: TextInput, name: TextInput, mimeType: TextInput): FilePayload {
  const unquoted = required(content, 'Content').replace(/^"|"$/g, '');
  const dataUri = DATA_URI.exec(unquoted);
  const fileContent = unquoted.slice(dataUri?.[0].length ?? 0).replace(/\s/g, '');
  if (!fileContent || fileContent.length % 4 !== 0 || !/^[A-Za-z\d+/]+={0,2}$/.test(fileContent)) {
    throw invalid('Content must be base64 text or a base64 data URI.');
  }
  const fileName = required(name, 'FileName');
  if (/[\\/:*?"<>|]/.test(fileName)) {
    throw invalid('FileName contains characters that are not allowed in a file name.');
  }
  return {
    fileContent,
    fileName,
    fileSize: Math.ceil(decodedBytes(fileContent) / 1024),
    mimeType: text(mimeType) ?? dataUri?.[1] ?? 'application/octet-stream',
  };
}
