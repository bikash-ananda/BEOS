export function specificationFilterValues(
  value: string,
): Array<string | number | boolean> {
  const values: Array<string | number | boolean> = [value];
  const number = Number(value);
  if (value && Number.isFinite(number) && String(number) === value)
    values.push(number);
  if (value === 'true' || value === 'false') values.push(value === 'true');
  return values;
}

export function matchesSpecification(
  specifications: Record<string, unknown> | null | undefined,
  key: string,
  value: string,
) {
  const actual = specifications?.[key];
  return typeof actual === 'string' ||
    typeof actual === 'number' ||
    typeof actual === 'boolean'
    ? String(actual) === value
    : false;
}
