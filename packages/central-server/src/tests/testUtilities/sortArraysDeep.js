const isPlainObject = value =>
  value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;

/** `JSON.stringify` with object keys sorted, so equal values give equal strings */
const stableStringify = value =>
  JSON.stringify(value, (_key, nested) =>
    isPlainObject(nested)
      ? Object.fromEntries(Object.entries(nested).sort(([a], [b]) => (a < b ? -1 : 1)))
      : nested,
  );

/**
 * Sorts arrays at every depth into a canonical order. Compare two values with this applied to both
 * to check they are deeply equal, ignoring the order of any arrays in them.
 *
 * @example
 * expect(sortArraysDeep(actual)).to.deep.equal(sortArraysDeep(expected));
 */
export const sortArraysDeep = value => {
  if (Array.isArray(value)) {
    return value
      .map(sortArraysDeep)
      .sort((a, b) => stableStringify(a).localeCompare(stableStringify(b)));
  }
  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, sortArraysDeep(nested)]),
    );
  }
  return value;
};
