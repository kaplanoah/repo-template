/** @param {unknown} value */
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Lists where `current` doesn't match `wanted`, as readable lines. Fields only `current` has are
 * ignored, since GitHub adds its own, but a list must hold exactly the wanted items, in any order.
 * @param {any} wanted
 * @param {any} current
 * @param {string} [path]
 * @returns {string[]}
 */
export function findDifferences(wanted, current, path = "") {
  if (Array.isArray(wanted)) return compareLists(wanted, current, path);
  if (isObject(wanted)) {
    return Object.keys(wanted).flatMap((key) =>
      findDifferences(wanted[key], current?.[key], path === "" ? key : `${path}.${key}`),
    );
  }
  if (wanted === current) return [];
  return [`${path}: ${JSON.stringify(current) ?? "not set"}, should be ${JSON.stringify(wanted)}`];
}

/**
 * @param {any[]} wanted
 * @param {any} current
 * @param {string} path
 */
function compareLists(wanted, current, path) {
  const remaining = Array.isArray(current) ? [...current] : [];
  const missing = wanted.filter((item) => {
    const index = remaining.findIndex((candidate) => findDifferences(item, candidate).length === 0);
    if (index !== -1) remaining.splice(index, 1);
    return index === -1;
  });
  return [
    ...missing.map((item) => `${path}: missing ${JSON.stringify(item)}`),
    ...remaining.map((item) => `${path}: has extra ${JSON.stringify(item)}`),
  ];
}
