// The text of the dashboard. All of it comes from the label table.
import { createContext, useContext } from 'react';

export type Label = (id: string, values?: Readonly<Record<string, string | number>>) => string;

export const LabelContext = createContext<Label>((id) => id);

export function useLabel(): Label {
  return useContext(LabelContext);
}

/** Puts the values in a text, for example in "{number} airlines". */
export function putValues(
  text: string,
  values: Readonly<Record<string, string | number>> = {},
): string {
  return text.replace(/\{(\w+)\}/g, (name, id: string) => String(values[id] ?? name));
}
