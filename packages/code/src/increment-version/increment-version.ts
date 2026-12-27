import type { IncrementVersionArgumentsType } from "./increment-version.type.js";
import { readPrerelease, readVersion } from "../utils/version.util.js";

/**
 * Gives the next version after `version`, or `undefined` when the text is not a
 * version with three numeric parts.
 *
 * It does what `inc` of the npm package `semver` does, and the result has no
 * leading `v` and no build data.
 *
 * - `"major"`, `"minor"` and `"patch"` raise that part and set the parts after
 *   it to 0. A pre-release of that very release is finished instead:
 *   `1.3.0-beta.1` with `"patch"` or `"minor"` gives `1.3.0`.
 * - With `prereleaseName`, they always raise the part and give `name.0`.
 * - `"prerelease"` raises the last number of the pre-release, or adds `.0`. On
 *   a release it raises the patch first. With `prereleaseName`, a pre-release
 *   that does not start with that name and a number becomes `name.0`. A name
 *   that sorts before the present one gives a lower version, such as `beta`
 *   after `rc`.
 *
 * Unlike `semver`, which ignores `prereleaseName` for `"major"`, `"minor"` and
 * `"patch"`, these three with a name give what `semver` gives for `premajor`,
 * `preminor` and `prepatch`. A `prereleaseName` that is not valid, also an
 * empty one or one with a number above the safe integer range, throws. A
 * leading `V` is allowed and the text has no length limit. Text around the
 * version such as `=1.0.0` or a space gives `undefined`, and so does a number
 * above the safe integer range in the version or the result. After `name`, only
 * a number is kept: `beta.-1` with the name `beta` gives `beta.0`.
 *
 * @throws {@link RangeError} When `release` is not one of the four release
 * types, such as `premajor` of `semver`, or `prereleaseName` is not made of
 * pre-release identifiers.
 * @example
 * incrementVersion({ version: "1.2.3", release: "minor" }) // "1.3.0"
 * incrementVersion({ version: "1.2.3", release: "minor", prereleaseName: "beta" }) // "1.3.0-beta.0"
 * incrementVersion({ version: "1.3.0-beta.0", release: "prerelease" }) // "1.3.0-beta.1"
 * incrementVersion({ version: "1.3.0-beta.1", release: "patch" }) // "1.3.0"
 * @see {@link getVersionDifference} Says which part differs between two versions.
 * @see {@link parseVersion} Reads the parts of a version.
 */
export function incrementVersion({
    version,
    release,
    prereleaseName,
}: IncrementVersionArgumentsType): string | undefined {
    const releaseIndex = readReleaseIndex(release);
    const name = readName(prereleaseName);
    const read = readVersion(version);
    if (read?.partCount !== 3) return undefined;

    const numbers = read.numbers.slice(0, 3);
    let { prerelease } = read;

    if (release !== "prerelease") {
        const isFinishing =
            name === undefined &&
            prerelease.length > 0 &&
            numbers.slice(releaseIndex + 1).every((value) => value === 0);
        if (!isFinishing) numbers[releaseIndex]! += 1;
        numbers.fill(0, releaseIndex + 1);
        prerelease = name === undefined ? [] : [...name, 0];
    } else {
        if (prerelease.length === 0) numbers[2]! += 1;
        prerelease = nextPrerelease(prerelease, name);
    }

    const isSafe = [...numbers, ...prerelease].every(
        (value) => typeof value !== "number" || Number.isSafeInteger(value),
    );
    if (!isSafe) return undefined;

    const suffix = prerelease.length === 0 ? "" : `-${prerelease.join(".")}`;

    return `${numbers.join(".")}${suffix}`;
}

/**
 * The place of the release type in the list of the four, which for the first
 * three is the place of the part it raises, or throws.
 */
function readReleaseIndex(release: string): number {
    const index = ["major", "minor", "patch", "prerelease"].indexOf(release);
    if (index === -1) {
        throw new RangeError(
            `incrementVersion: release must be "major", "minor", "patch" or "prerelease", received ${JSON.stringify(release)}`,
        );
    }

    return index;
}

/** Reads the identifiers of a pre-release name, or throws. */
function readName(
    prereleaseName: string | undefined,
): (string | number)[] | undefined {
    if (prereleaseName === undefined) return undefined;

    const name = readPrerelease(prereleaseName);
    if (name === undefined) {
        throw new RangeError(
            `incrementVersion: prereleaseName must be pre-release identifiers such as "beta", received ${JSON.stringify(prereleaseName)}`,
        );
    }

    return name;
}

/** The pre-release after `prerelease`, under `name` when it is given. */
function nextPrerelease(
    prerelease: readonly (string | number)[],
    name: readonly (string | number)[] | undefined,
): (string | number)[] {
    const next = [...prerelease];
    let index = next.length - 1;
    while (index >= 0 && typeof next[index] !== "number") index -= 1;
    if (index === -1) {
        next.push(0);
    } else {
        next[index] = (next[index] as number) + 1;
    }
    if (name === undefined) return next;

    const hasName =
        name.every((identifier, position) => next[position] === identifier) &&
        typeof next[name.length] === "number";

    return hasName ? next : [...name, 0];
}
