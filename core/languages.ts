/** Other languages follow the first text: "Save first [1043] Sla eerst op". */
export const splitLanguages = (text: string): string[] => text.split(/\[(\d{4,5})\](?!\()/);

/** The text in the language of the user, when there is one. */
export function ownLanguage(others: string[], language: string): string | undefined {
  const own = others.findIndex((part, index) => index % 2 === 0 && part === language);
  return own < 0 ? undefined : others[own + 1];
}
