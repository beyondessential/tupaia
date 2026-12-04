/**
 * @returns A copy of `array` without the item at `index`. Does not mutate `array`.
 */
export const removeAt = <T>(array: readonly T[], index: number): T[] => {
  if (typeof index !== 'number' || index < 0 || !Number.isFinite(index)) {
    throw new Error(`Index '${index}' is not a positive integer`);
  }
  return [...array.slice(0, index), ...array.slice(index + 1)];
};
