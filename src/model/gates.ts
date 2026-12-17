// The gates in a group with subsequent numbers.
import type { GateGroup } from './types.ts';

/** The letters before the number, the number, and the letter after it. An example is C48A. */
const PARTS = /^([A-Z]*)([0-9]+)([A-Z]?)$/;

/** Two doors with the same number, for example C48A and C48B, are one gate. */
const LETTER = /(?<=[0-9])[A-Z]$/;

/** Gives all numbers from the first one to the last one. */
const numbersBetween = (first: number, last: number): number[] =>
  Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index);

/**
 * Gives each gate of the group. In a group, the numbers are subsequent, for example A6 to A10, or the
 * letters are subsequent, for example 49A to 49J. If not, the result is empty.
 */
export function gatesOf({ first, last }: GateGroup): string[] {
  if (first === last) return [first];
  const [, area = '', number = '', letter = ''] = PARTS.exec(first) ?? [];
  const [, lastArea = '', lastNumber = '', lastLetter = ''] = PARTS.exec(last) ?? [];
  if (area !== lastArea) return [];
  if (letter === '' && lastLetter === '')
    return numbersBetween(Number(number), Number(lastNumber)).map(
      (gate) => `${area}${String(gate).padStart(number.length, String(0))}`,
    );
  if (letter === '' || lastLetter === '' || number !== lastNumber) return [];
  return numbersBetween(letter.charCodeAt(0), lastLetter.charCodeAt(0)).map(
    (code) => `${area}${number}${String.fromCharCode(code)}`,
  );
}

/** The number of different gates. One gate can have more than one door. */
export const countGates = (groups: readonly GateGroup[]): number =>
  new Set(groups.flatMap(gatesOf).map((gate) => gate.replace(LETTER, ''))).size;
