/** Compares 2 JSON values. The sequence of the fields in an object is not important. */
export function isSameValue(first: unknown, second: unknown): boolean {
  if (first === second) return true;
  if (typeof first !== 'object' || typeof second !== 'object') return false;
  if (first === null || second === null || Array.isArray(first) !== Array.isArray(second))
    return false;
  const names = Object.keys(first);
  return (
    names.length === Object.keys(second).length &&
    names.every(
      (name) =>
        Object.hasOwn(second, name) &&
        isSameValue(
          (first as Record<string, unknown>)[name],
          (second as Record<string, unknown>)[name],
        ),
    )
  );
}
