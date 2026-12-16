// The only module that uses Ajv.
import { Ajv2020, type ErrorObject, type FuncKeywordDefinition } from 'ajv/dist/2020.js';

export type Schema = { readonly $id: string } & Readonly<Record<string, unknown>>;

export interface SchemaChecker {
  has(schemaId: string): boolean;
  /** Gives one message for each error. A value that has no time uses `time`. */
  check(schemaId: string, value: unknown, time?: string): string[];
}

/** Gives a message if an item cannot refer to the identifier at that time. */
export type LookUp = (kind: string, id: string, time: string | undefined) => string | undefined;

/** The fields that give the time of a record or of one change in a record. */
export const TIME_FIELDS: readonly string[] = ['at', 'sentAt', 'acceptedAt', 'startedAt'];

// The model compares dates as text. Thus, each year must have 4 numbers, also after the model adds months.
const DATE = /^2\d{3}-\d{2}-\d{2}$/;
const TIME = /^2\d{3}-\d{2}-\d{2}T\d{2}:\d{2}Z$/;

// `Date.parse` accepts "2026-02-30". Thus, compare the result with the text.
function isCorrectTime(text: string, shape: RegExp): boolean {
  const time = shape.test(text) ? Date.parse(text) : Number.NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(text.replace('Z', ''));
}

function timeIn(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const fields = value as Readonly<Record<string, unknown>>;
  const time = TIME_FIELDS.map((name) => fields[name]).find((field) => typeof field === 'string');
  return time as string | undefined;
}

function message(error: ErrorObject): string {
  const location = error.instancePath === '' ? '' : `${error.instancePath.slice(1)}: `;
  const { additionalProperty, unevaluatedProperty, allowedValues } = error.params;
  const unknown = additionalProperty ?? unevaluatedProperty;
  if (unknown !== undefined) return `${location}The field "${unknown}" is not in the schema.`;
  if (allowedValues !== undefined)
    return `${location}Use one of these: ${allowedValues.join(', ')}.`;
  return `${location}${error.message}`;
}

/** Stops a list that has the same item 2 times, because the totals must count it only 1 time. */
const uniqueField: NonNullable<FuncKeywordDefinition['validate']> = (
  field: string,
  items: readonly Readonly<Record<string, unknown>>[],
) => {
  const values = items.map((item) => item?.[field]);
  const value = values.find((other, index) => values.indexOf(other) !== index);
  uniqueField.errors =
    value === undefined ? [] : [{ message: `"${value}" is in the list 2 times.`, params: {} }];
  return value === undefined;
};

/** Stops a value without its date or its source. All the fields have a value, or all are empty. */
const emptyTogether: NonNullable<FuncKeywordDefinition['validate']> = (
  fields: readonly string[],
  item: Readonly<Record<string, unknown>>,
) => {
  const empty = fields.filter((field) => item[field] === null);
  const isCorrect = empty.length === 0 || empty.length === fields.length;
  const message = `Give a value to all of these fields, or to none: ${fields.join(', ')}.`;
  emptyTogether.errors = isCorrect ? [] : [{ message, params: {} }];
  return isCorrect;
};

export function makeSchemaChecker(schemas: readonly Schema[], lookUp: LookUp): SchemaChecker {
  let timeOfValue: string | undefined;
  const refersTo: NonNullable<FuncKeywordDefinition['validate']> = (
    kind: string,
    id: string,
    _,
    context,
  ) => {
    const time = timeIn(context?.parentData) ?? timeIn(context?.rootData) ?? timeOfValue;
    const text = lookUp(kind, id, time);
    refersTo.errors = text === undefined ? [] : [{ message: text, params: {} }];
    return text === undefined;
  };

  const ajv = new Ajv2020({ allErrors: true, allowUnionTypes: true, strictTypes: false });
  ajv.addFormat('date', (text: string) => isCorrectTime(text, DATE));
  ajv.addFormat('utc-time', (text: string) => isCorrectTime(text, TIME));
  ajv.addKeyword({ keyword: 'change', schemaType: 'string' });
  ajv.addKeyword({ keyword: 'tableVersion', schemaType: 'number' });
  ajv.addKeyword({
    keyword: 'uniqueField',
    type: 'array',
    schemaType: 'string',
    errors: true,
    validate: uniqueField,
  });
  ajv.addKeyword({
    keyword: 'emptyTogether',
    type: 'object',
    schemaType: 'array',
    errors: true,
    validate: emptyTogether,
  });
  ajv.addKeyword({
    keyword: 'refersTo',
    type: 'string',
    schemaType: 'string',
    errors: true,
    validate: refersTo,
  });
  for (const schema of schemas) ajv.addSchema(schema);

  // Ajv ignores a "#" at the end of an identifier. Thus, do not use Ajv to find if a schema is there.
  const ids = new Set(schemas.map((schema) => schema.$id));
  const has = (schemaId: string) => ids.has(`/${schemaId}`);
  return {
    has,
    check(schemaId, value, time) {
      const validate = has(schemaId) ? ajv.getSchema(`/${schemaId}`) : undefined;
      if (validate === undefined) return [`There is no schema "${schemaId}".`];
      timeOfValue = time;
      return validate(value) ? [] : (validate.errors ?? []).map(message);
    },
  };
}
