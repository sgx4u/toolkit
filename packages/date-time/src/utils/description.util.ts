/** @returns `a`, `a and b`, or `a, b and c`. */
export function joinWithAnd(items: readonly string[]): string {
    if (items.length < 2) return items.join("");

    return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const ordinalWords = [
    "first",
    "second",
    "third",
    "fourth",
    "fifth",
    "sixth",
    "seventh",
    "eighth",
    "ninth",
    "tenth",
];

/**
 * @param value - A non-zero integer. A negative value counts from the end.
 * @returns `1st`, `2nd`, `last`, `second-to-last`, and so on.
 */
export function formatOrdinal(value: number): string {
    const size = Math.abs(value);
    if (value === -1) return "last";

    const suffix =
        size % 100 >= 11 && size % 100 <= 13
            ? "th"
            : (["th", "st", "nd", "rd"][size % 10] ?? "th");

    return value < 0
        ? `${ordinalWords[size - 1] ?? `${size}${suffix}`}-to-last`
        : `${size}${suffix}`;
}

/**
 * Writes sorted integers with each run of three or more consecutive values
 * as `a through b`.
 *
 * @param label - Writes one value.
 */
export function describeNumberRuns({
    values,
    label,
}: {
    values: readonly number[];
    label: (value: number) => string;
}): string {
    const items: string[] = [];
    let index = 0;
    while (index < values.length) {
        let end = index;
        while (values[end + 1] === (values[end] as number) + 1) end += 1;
        const first = label(values[index] as number);
        if (end - index >= 2) {
            items.push(`${first} through ${label(values[end] as number)}`);
            index = end + 1;
        } else {
            items.push(first);
            index += 1;
        }
    }

    return joinWithAnd(items);
}
