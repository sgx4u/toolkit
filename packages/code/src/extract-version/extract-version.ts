import type { ExtractVersionArgumentsType } from "./extract-version.type.js";
import { readNumber, readPrerelease } from "../utils/version.util.js";

/**
 * Finds the first version in a text and gives it with three numeric parts, or
 * `undefined` when there is none.
 *
 * The call takes the text itself or one arguments object. The version is the
 * first number that has a dot and another number after it, or, when the text
 * has none, the first number: `python3 3.12.1` gives `3.12.1` and `node 22`
 * gives `22.0.0`. Up to three numbers are read. A missing part is 0 and a
 * fourth is dropped, so `release-2.1` gives `2.1.0`. When the version has a
 * part with a leading zero, as in `24.04` or a date, or above the safe integer
 * range, the answer is `undefined`; no other number is tried. With
 * `includePrerelease`, the identifiers after a `-` are kept up to the first one
 * that is not valid, so `tool-1.0.0-linux.tar.gz` keeps `linux.tar.gz`. Build
 * data is never kept. A pre-release starts only at a `-` straight after the
 * last number read, so `1.0.0.4-rc` gives `1.0.0`. Nothing throws.
 *
 * Unlike `coerce` of the npm package `semver`, which takes the first number of
 * the text and skips one of more than 16 digits, a number with a dot wins over
 * one without.
 *
 * @example
 * extractVersion("git version 2.45.1.windows.1") // "2.45.1"
 * extractVersion("app@2.1") // "2.1.0"
 * extractVersion("python3 3.12.1") // "3.12.1"
 * extractVersion({ text: "v3.0.0-rc.2", includePrerelease: true }) // "3.0.0-rc.2"
 * extractVersion("no digits here") // undefined
 * @see {@link parseVersion} Reads a text that is a version and nothing else.
 */
export function extractVersion(
    input: string | ExtractVersionArgumentsType,
): string | undefined {
    const { text, includePrerelease = false } =
        typeof input === "string" ? { text: input } : input;
    const match = findNumbers(text);
    if (match === undefined) return undefined;

    const numbers = match[0].split(".").map(readNumber);
    if (numbers.includes(undefined)) return undefined;

    const [major, minor = 0, patch = 0] = numbers;
    const suffix = includePrerelease
        ? readSuffix(text.slice(match.index + match[0].length))
        : "";

    return `${major}.${minor}.${patch}${suffix}`;
}

/** The first run of numbers with a dot in it, or else the first number. */
function findNumbers(text: string): RegExpExecArray | undefined {
    let single: RegExpExecArray | undefined;
    for (const match of text.matchAll(/[0-9]+(?:\.[0-9]+){0,2}/g)) {
        if (match[0].includes(".")) return match;
        single ??= match;
    }

    return single;
}

/** The pre-release at the start of `rest`, with its `-`, or an empty text. */
function readSuffix(rest: string): string {
    const match = /^-[0-9A-Za-z.-]*/.exec(rest);
    if (match === null) return "";

    const parts = match[0].slice(1).split(".");
    const end = parts.findIndex((part) => readPrerelease(part) === undefined);
    const kept = end === -1 ? parts : parts.slice(0, end);

    return kept.length === 0 ? "" : `-${kept.join(".")}`;
}
