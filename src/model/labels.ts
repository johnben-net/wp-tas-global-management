// The texts of the register. All of them come from the label table.
import type { Files, Row } from './types.ts';

export type Values = Readonly<Record<string, string | number>>;

export type Label = (id: string, values?: Values) => string;

/** A name in a text, for example in "{number} airlines". Its value replaces it. */
const NAME = /\{(\w+)\}/g;

export const namesInText = (text: string): string[] =>
  [...text.matchAll(NAME)].map(([, name = '']) => name);

/** Puts the values in a text. A name without a value stays. */
export const putValues = (text: string, values: Values = {}): string =>
  text.replace(NAME, (place, name: string) => String(values[name] ?? place));

/** Connects texts with a label, for example with "{first}, {next}". */
export function connect(
  texts: readonly string[],
  connection: (values: { readonly first: string; readonly next: string }) => string,
): string {
  const [start = '', ...others] = texts;
  return others.reduce((first, next) => connection({ first, next }), start);
}

/** Makes one text from a list, for example "LV, Portugal". */
export const listOf = (label: Label, texts: readonly string[]) =>
  connect(texts, (values) => label('list', values));

/** Shows the part of a file or a record before its message. */
export const messageFor = (label: Label, item: string, message: string) =>
  label('itemMessage', { item, message });

function rowsOf(text: string | undefined): readonly Row[] {
  try {
    const rows: unknown = JSON.parse(text ?? '').rows;
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

/** The data report needs these texts before the register is complete. Thus, they come directly from the file. */
export function readLabels(files: Files): Label {
  const labels = new Map(
    rowsOf(files.get('tables/labels.json')).map((row) => [row?.id, row?.label]),
  );
  return (id, values) => putValues(labels.get(id) ?? id, values);
}
