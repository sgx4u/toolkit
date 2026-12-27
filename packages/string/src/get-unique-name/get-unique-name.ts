import type { GetUniqueNameArgumentsType } from "./get-unique-name.type.js";

const defaultSuffix = " ({n})";

/** A longer number belongs to the name: counting on from it would lose digits. */
const largestReadNumber = 1e12;

/**
 * Returns `name`, or the same stem with the next free number.
 *
 * When `name` is free it is returned unchanged. When it is taken, the function
 * tries the stem with ` (2)`, ` (3)` and so on. A name that already ends with
 * that suffix is counted on, so `"Report (2)"` becomes `"Report (3)"` and not
 * `"Report (2) (2)"`. `keepExtension` puts the suffix before the last
 * extension. `suffix` sets the shape, such as `"-{n}"` for a slug; a final
 * number of the slug then counts as the suffix, so `"trip-2026"` becomes
 * `"trip-2027"`. A number written with leading zeros keeps its width, so
 * `"img-007"` becomes `"img-008"`. Nothing throws and no input is mutated.
 *
 * @example
 * getUniqueName({ name: "Report", taken: ["Report"] }) // "Report (2)"
 * getUniqueName({ name: "Report (2)", taken: ["Report (2)"] }) // "Report (3)"
 * getUniqueName({ name: "photo.png", taken: ["photo.png"], keepExtension: true })
 * // "photo (2).png"
 * getUniqueName({ name: "img-007", taken: ["img-007"], suffix: "-{n}" }) // "img-008"
 * @see {@link toFilename} Turns text into one safe file name.
 * @see {@link slugify} Builds a slug from letters and digits.
 */
export function getUniqueName({
    name,
    taken,
    keepExtension = false,
    suffix = defaultSuffix,
    ignoreCase = false,
}: GetUniqueNameArgumentsType): string {
    const used = new Set(
        taken.map((entry) => (ignoreCase ? entry.toLowerCase() : entry)),
    );
    if (!used.has(ignoreCase ? name.toLowerCase() : name)) return name;

    const shape = suffix.includes("{n}") ? suffix : defaultSuffix;
    const extension = keepExtension ? readExtension(name) : "";
    const { stem, number, width } = readNumberedName(
        name.slice(0, name.length - extension.length),
        shape,
    );
    // Every number gives another name, so a free one comes within `taken`.
    for (let next = number + 1; ; next += 1) {
        const digits = String(next).padStart(width, "0");
        const candidate = stem + shape.replace("{n}", digits) + extension;
        const key = ignoreCase ? candidate.toLowerCase() : candidate;
        if (!used.has(key)) return candidate;
    }
}

/** The last extension, including the dot, or `""`. */
function readExtension(name: string): string {
    const dot = name.lastIndexOf(".");
    if (dot <= 0 || dot === name.length - 1) return "";

    return name.slice(dot);
}

/**
 * Splits `body` from a trailing numbered suffix that matches `shape`. A name
 * without one is number 1. Only a number written with a leading zero has a
 * width to keep.
 */
function readNumberedName(
    body: string,
    shape: string,
): { stem: string; number: number; width: number } {
    const marker = "{n}";
    const markerIndex = shape.indexOf(marker);
    const prefix = shape.slice(0, markerIndex);
    const after = shape.slice(markerIndex + marker.length);
    const unnumbered = { stem: body, number: 1, width: 0 };
    if (!body.endsWith(after)) return unnumbered;

    const numbered = body.slice(0, body.length - after.length);
    // The lookbehind keeps the search linear.
    const digits = /(?<!\d)\d+$/u.exec(numbered)?.[0] ?? "";
    const beforeDigits = numbered.slice(0, numbered.length - digits.length);
    const number = Number(digits);
    if (
        !beforeDigits.endsWith(prefix) ||
        number < 1 ||
        number > largestReadNumber
    ) {
        return unnumbered;
    }

    return {
        stem: beforeDigits.slice(0, beforeDigits.length - prefix.length),
        number,
        width: digits.startsWith("0") ? digits.length : 0,
    };
}
