export const toSafeNumber = (value: bigint | number): number => {
  const numericValue = typeof value === 'bigint' ? Number(value) : value;

  if (!Number.isSafeInteger(numericValue)) {
    throw new RangeError('Value cannot be represented safely as a number');
  }

  return numericValue;
};
