import {
    compareReadVersions,
    readNumber,
    readVersion,
} from "./version.util.js";
import type { ReadVersionType } from "./version.util.js";

/** One bound a version must keep, such as `>=1.2.0`. */
type ComparatorType = {
    operator: "<" | "<=" | ">" | ">=" | "=";
    version: ReadVersionType;
};

/** A range: a version fits when it keeps every bound of one of the lists. */
type ReadRangeType = ComparatorType[][];

/** A version in a range, whose last parts may be left out or be `x` or `*`. */
type PartialType = {
    /** The numbers before the first part that is left out or a wildcard. */
    numbers: number[];
    prerelease: (string | number)[];
};

const operators = ["^", "~>", "~", ">=", "<=", ">", "<", "="];

/**
 * Reads a range in npm syntax.
 *
 * With `includePrereleases`, the lower bound of a partial version or a hyphen
 * range is its lowest pre-release, as npm does.
 *
 * @throws {@link RangeError} When `range` is not a range.
 */
export function readRange(
    range: string,
    includePrereleases: boolean,
    functionName: string,
): ReadRangeType {
    return range.split("||").map((alternative) => {
        const comparators = readAlternative(alternative, includePrereleases);
        if (comparators === undefined) {
            throw new RangeError(
                `${functionName}: range must be a range in npm syntax, received ${JSON.stringify(range)}`,
            );
        }

        return comparators;
    });
}

/**
 * Whether a version fits a range. Unless `includePrereleases`, a pre-release
 * fits only a list that names a pre-release of the same numbers.
 */
export function isInRange(
    version: ReadVersionType,
    range: ReadRangeType,
    includePrereleases: boolean,
): boolean {
    return range.some(
        (comparators) =>
            comparators.every((comparator) =>
                keepsComparator(version, comparator),
            ) &&
            (includePrereleases ||
                version.prerelease.length === 0 ||
                comparators.some((comparator) =>
                    isSamePrereleaseLine(version, comparator.version),
                )),
    );
}

/** Reads the part of a range between two `||`, or gives `undefined`. */
function readAlternative(
    text: string,
    includePrereleases: boolean,
): ComparatorType[] | undefined {
    const trimmed = text.trim();
    const words = trimmed === "" ? [] : trimmed.split(/\s+/);
    if (words[1] === "-") {
        return words.length === 3
            ? readHyphenRange(words[0]!, words[2]!, includePrereleases)
            : undefined;
    }

    const comparators: ComparatorType[] = [];
    let pending = "";
    for (const word of words) {
        // An operator may stand apart from its version: `>= 1.2.0`.
        if (operators.includes(word)) {
            if (pending !== "") return undefined;
            pending = word;
            continue;
        }

        const next = readSimpleRange(pending + word, includePrereleases);
        if (next === undefined) return undefined;
        comparators.push(...next);
        pending = "";
    }

    return pending === "" ? comparators : undefined;
}

/** Reads `from - to`, where both ends count. */
function readHyphenRange(
    from: string,
    to: string,
    includePrereleases: boolean,
): ComparatorType[] | undefined {
    const lower = readPartial(from);
    const upper = readPartial(to);
    if (lower === undefined || upper === undefined) return undefined;

    const comparators: ComparatorType[] = [];
    if (lower.numbers.length > 0) {
        const isExact = lower.prerelease.length > 0;
        comparators.push({
            operator: ">=",
            version: toVersion(
                lower.numbers,
                isExact || !includePrereleases ? lower.prerelease : [0],
            ),
        });
    }
    if (upper.numbers.length === 3) {
        comparators.push({
            operator: "<=",
            version: toVersion(upper.numbers, upper.prerelease),
        });
    } else if (upper.numbers.length > 0) {
        comparators.push(below(upper.numbers, upper.numbers.length - 1));
    }

    return comparators;
}

/** Reads one word of a range, such as `^1.2`, `<2` or `1.x`. */
function readSimpleRange(
    word: string,
    includePrereleases: boolean,
): ComparatorType[] | undefined {
    const operator = operators.find((entry) => word.startsWith(entry)) ?? "";
    const partial = readPartial(word.slice(operator.length));
    if (partial === undefined) return undefined;

    const { numbers, prerelease } = partial;
    const count = numbers.length;
    if (count === 0) {
        // `>*` and `<*` fit nothing; every other form of `*` fits all.
        return operator === ">" || operator === "<"
            ? [{ operator: "<", version: toVersion([], [0]) }]
            : [];
    }

    const lowest = toVersion(
        numbers,
        count < 3 && includePrereleases ? [0] : prerelease,
    );

    if (operator === "^") {
        const changed = numbers.findIndex((value) => value !== 0);

        return [
            { operator: ">=", version: lowest },
            below(numbers, changed === -1 ? count - 1 : changed),
        ];
    }
    if (operator === "~" || operator === "~>") {
        return [
            { operator: ">=", version: lowest },
            below(numbers, Math.min(count - 1, 1)),
        ];
    }
    if (count === 3) {
        return [
            {
                operator: (operator || "=") as ComparatorType["operator"],
                version: lowest,
            },
        ];
    }
    if (operator === ">=") return [{ operator: ">=", version: lowest }];
    if (operator === "<") {
        return [{ operator: "<", version: toVersion(numbers, [0]) }];
    }
    if (operator === "<=") return [below(numbers, count - 1)];
    if (operator === ">") {
        const next = [...numbers];
        next[count - 1]! += 1;

        return [
            {
                operator: ">=",
                version: toVersion(next, includePrereleases ? [0] : []),
            },
        ];
    }

    return [{ operator: ">=", version: lowest }, below(numbers, count - 1)];
}

/**
 * Reads `1`, `1.2`, `1.x`, `v1.2.3-beta` or `*`, or gives `undefined`. Only a
 * full version has a pre-release or build data, and no number follows a
 * wildcard.
 */
function readPartial(text: string): PartialType | undefined {
    const rest = /^[vV]/.test(text) ? text.slice(1) : text;
    // `readVersion` takes a `v` of its own, so `vv1.2.3` stops here.
    const full = /^[vV]/.test(rest) ? undefined : readVersion(rest);
    if (full?.partCount === 3) {
        return {
            numbers: full.numbers.slice(0, 3),
            prerelease: full.prerelease,
        };
    }

    const parts = rest.split(".");
    if (parts.length > 3) return undefined;

    const numbers: number[] = [];
    let hasWildcard = false;
    for (const part of parts) {
        if (part === "x" || part === "X" || part === "*") {
            hasWildcard = true;
            continue;
        }

        const value = readNumber(part);
        if (value === undefined || hasWildcard) return undefined;
        numbers.push(value);
    }

    return { numbers, prerelease: [] };
}

/** The bound below the next version at `index`: `<1.3.0-0` for 1.2 at 1. */
function below(numbers: readonly number[], index: number): ComparatorType {
    const next = numbers.slice(0, index + 1);
    next[index]! += 1;

    // `-0` is the lowest pre-release, so no pre-release of the next version fits.
    return { operator: "<", version: toVersion(next, [0]) };
}

/** A version from up to three numbers and a pre-release. */
function toVersion(
    numbers: readonly number[],
    prerelease: (string | number)[],
): ReadVersionType {
    const [major = 0, minor = 0, patch = 0] = numbers;

    return {
        numbers: [major, minor, patch, 0],
        partCount: 3,
        prerelease,
        build: [],
    };
}

/** Whether `version` keeps one bound. */
function keepsComparator(
    version: ReadVersionType,
    comparator: ComparatorType,
): boolean {
    const order = compareReadVersions(version, comparator.version);
    if (order === 0) return comparator.operator.endsWith("=");

    return comparator.operator.startsWith(order < 0 ? "<" : ">");
}

/** Whether a bound names a pre-release of the numbers of `version`. */
function isSamePrereleaseLine(
    version: ReadVersionType,
    bound: ReadVersionType,
): boolean {
    return (
        bound.prerelease.length > 0 &&
        bound.numbers.every((value, index) => {
            // A range cannot name a fourth part.
            return index === 3 || value === version.numbers[index];
        })
    );
}
