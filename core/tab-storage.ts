/** Shared by the pages in one browser tab. Undefined when the browser blocks storage. */
export function tabStorage(): Storage | undefined {
  try {
    return globalThis.sessionStorage;
  } catch {
    return undefined;
  }
}
