/** A version text read into its parts. */
export type ReadVersionType = {
    /** Major, minor, patch and revision. A part the text leaves out is 0. */
    numbers: [number, number, number, number];
    /** How many numeric parts the text has, from 1 to 4. */
    partCount: number;
    /** Pre-release identifiers, numbers as numbers. */
    prerelease: (string | number)[];
    /** Build identifiers as written. */
    build: string[];
};

/**
 * Reads a version with one to four numeric parts, an optional leading `v` or
 * `V`, a pre-release and build data, or gives `undefined`.
 */
export function readVersion(text: string): ReadVersionType | undefined {
    const plus = text.indexOf("+");
    const build = plus === -1 ? [] : text.slice(plus + 1).split(".");
    if (!build.every(isIdentifier)) return undefined;

    const main = plus === -1 ? text : text.slice(0, plus);
    const hyphen = main.indexOf("-");
    const prerelease =
        hyphen === -1 ? [] : readPrerelease(main.slice(hyphen + 1));
    if (prerelease === undefined) return undefined;

    let core = hyphen === -1 ? main : main.slice(0, hyphen);
    if (core.startsWith("v") || core.startsWith("V")) core = core.slice(1);
    const parts = core.split(".");
    if (parts.length > 4) return undefined;

    const numbers: ReadVersionType["numbers"] = [0, 0, 0, 0];
    for (const [index, part] of parts.entries()) {
        const value = readNumber(part);
        if (value === undefined) return undefined;
        numbers[index] = value;
    }

    return { numbers, partCount: parts.length, prerelease, build };
}

/**
 * Reads dot-separated pre-release identifiers, or gives `undefined` when one is
 * empty, has another character, or is a number with a leading zero or above the
 * safe integer range.
 */
export function readPrerelease(text: string): (string | number)[] | undefined {
    const identifiers: (string | number)[] = [];
    for (const part of text.split(".")) {
        if (!isIdentifier(part)) return undefined;
        if (!/^[0-9]+$/.test(part)) {
            identifiers.push(part);
            continue;
        }

        const value = readNumber(part);
        if (value === undefined) return undefined;
        identifiers.push(value);
    }

    return identifiers;
}

/**
 * Reads `0` or digits without a leading zero as a safe integer, or gives
 * `undefined`.
 */
export function readNumber(text: string): number | undefined {
    if (!/^(?:0|[1-9][0-9]*)$/.test(text)) return undefined;
    const value = Number(text);

    return Number.isSafeInteger(value) ? value : undefined;
}

/**
 * Orders two read versions by SemVer precedence: the numbers, then the
 * pre-release, where a version without one is the higher. Build data is
 * ignored.
 */
export function compareReadVersions(
    first: ReadVersionType,
    second: ReadVersionType,
): -1 | 0 | 1 {
    for (const [index, value] of first.numbers.entries()) {
        const other = second.numbers[index]!;
        if (value !== other) return value < other ? -1 : 1;
    }

    return comparePrereleases(first.prerelease, second.prerelease);
}

/** Orders two pre-releases. An empty one is a release and is the higher. */
export function comparePrereleases(
    first: readonly (string | number)[],
    second: readonly (string | number)[],
): -1 | 0 | 1 {
    if (first.length === 0 || second.length === 0) {
        if (first.length === second.length) return 0;

        return first.length === 0 ? 1 : -1;
    }

    for (const [index, value] of first.entries()) {
        const other = second[index];
        if (other === undefined) return 1;
        if (value === other) continue;
        // A numeric identifier is lower than a text identifier.
        if (typeof value !== typeof other) {
            return typeof value === "number" ? -1 : 1;
        }

        return value < other ? -1 : 1;
    }

    return first.length === second.length ? 0 : -1;
}

/** Whether `text` is one or more `0-9A-Za-z-` characters. */
function isIdentifier(text: string): boolean {
    return /^[0-9A-Za-z-]+$/.test(text);
}
