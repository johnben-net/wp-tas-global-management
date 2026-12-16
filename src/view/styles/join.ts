/** Puts the names of styles together. A name that does not apply can be `false` or empty. */
export const join = (...names: readonly (string | false | undefined)[]) =>
  names.filter(Boolean).join(' ');
