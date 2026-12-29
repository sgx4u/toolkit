/**
 * Writes parsed JSON with every object's keys sorted by UTF-16 code units. A
 * `bigint` is written as a number. An empty `indent` writes no white space.
 */
export function writeSortedJson(
    value: unknown,
    indent: string,
    level = "",
): string {
    if (typeof value === "bigint") return value.toString();

    if (value === null || typeof value !== "object") {
        return JSON.stringify(value);
    }

    const inner = level + indent;
    const isArray = Array.isArray(value);
    const items = isArray
        ? value.map((item) => writeSortedJson(item, indent, inner))
        : Object.keys(value)
              .sort()
              .map((key) => {
                  const item = (value as Record<string, unknown>)[key];
                  const written = writeSortedJson(item, indent, inner);

                  return `${JSON.stringify(key)}:${indent && " "}${written}`;
              });
    const [open, close] = isArray ? ["[", "]"] : ["{", "}"];
    if (!indent || items.length === 0) return open + items.join(",") + close;

    return `${open}\n${inner}${items.join(`,\n${inner}`)}\n${level}${close}`;
}
