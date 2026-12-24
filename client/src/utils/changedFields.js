export function changedFields(original, values) {
  return Object.fromEntries(
    Object.entries(values).filter(([field, value]) => value !== original[field]),
  );
}
