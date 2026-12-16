export function total(numbers: readonly number[]): number {
  return numbers.reduce((sum, number) => sum + number, 0);
}

/** Gives no result if a value is missing. */
export function multiply(first: number | null, second: number | null): number | null {
  return first === null || second === null ? null : first * second;
}

/** Gives no result if a value is missing, or if a value is divided by 0. */
export function divide(first: number | null, second: number | null): number | null {
  return first === null || second === null || second === 0 ? null : first / second;
}
