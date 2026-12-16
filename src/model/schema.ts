// The only module that uses Ajv.
import { Ajv2020, type ErrorObject, type FuncKeywordDefinition } from 'ajv/dist/2020.js';
import type { DataValidationCxt } from 'ajv/dist/types/index.js';
import { DATE_FORMAT, TIME_FORMAT } from '../constants.ts';
import { type Label, listOf, messageFor } from './labels.ts';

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

function causeOf(error: ErrorObject, label: Label): string {
  const { additionalProperty, unevaluatedProperty, allowedValues } = error.params;
  const unknown = additionalProperty ?? unevaluatedProperty;
  if (unknown !== undefined) return label('fieldIsNotInSchema', { field: unknown });
  if (allowedValues !== undefined)
    return label('possibleValues', { values: listOf(label, allowedValues.map(String)) });
  return error.message ?? error.keyword;
}

function messageOf(error: ErrorObject, label: Label): string {
  const cause = causeOf(error, label);
  const location = error.instancePath.slice(1);
  return location === '' ? cause : messageFor(label, location, cause);
}

type Validate = NonNullable<FuncKeywordDefinition['validate']>;

/** A rule of the schemas that Ajv does not have. It gives a message if the value is not correct. */
function ruleOf<Parameter, Value>(
  examine: (parameter: Parameter, value: Value, context?: DataValidationCxt) => string | undefined,
): Validate {
  const validate: Validate = (
    parameter: Parameter,
    value: Value,
    _?: unknown,
    context?: DataValidationCxt,
  ) => {
    const message = examine(parameter, value, context);
    validate.errors = message === undefined ? [] : [{ message, params: {} }];
    return message === undefined;
  };
  return validate;
}

export function makeSchemaChecker(
  schemas: readonly Schema[],
  label: Label,
  lookUp: LookUp,
): SchemaChecker {
  let timeOfValue: string | undefined;
  const refersTo = ruleOf((kind: string, id: string, context) => {
    const time = timeIn(context?.parentData) ?? timeIn(context?.rootData) ?? timeOfValue;
    return lookUp(kind, id, time);
  });
  // The totals must count each item of a list only one time.
  const uniqueField = ruleOf(
    (field: string, items: readonly Readonly<Record<string, unknown>>[]) => {
      const values = items.map((item) => item?.[field]);
      const value = values.find((other, index) => values.indexOf(other) !== index);
      return value === undefined ? undefined : label('valueIsNotUnique', { value: String(value) });
    },
  );
  // A value must have its date and its source. All the fields have a value, or all are empty.
  const emptyTogether = ruleOf(
    (fields: readonly string[], item: Readonly<Record<string, unknown>>) => {
      const empty = fields.filter((field) => item[field] === null);
      return empty.length === 0 || empty.length === fields.length
        ? undefined
        : label('fieldsAreNotComplete', { fields: listOf(label, fields) });
    },
  );

  const ajv = new Ajv2020({ allErrors: true, allowUnionTypes: true, strictTypes: false });
  ajv.addFormat('date', (text: string) => isCorrectTime(text, DATE_FORMAT));
  ajv.addFormat('utc-time', (text: string) => isCorrectTime(text, TIME_FORMAT));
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
      if (validate === undefined) return [label('schemaIsMissing', { id: schemaId })];
      timeOfValue = time;
      return validate(value) ? [] : (validate.errors ?? []).map((error) => messageOf(error, label));
    },
  };
}
