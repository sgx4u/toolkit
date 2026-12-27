import type { GetVersionDifferenceArgumentsType } from "./get-version-difference.type.js";
import type { VersionReleaseType } from "../increment-version/increment-version.type.js";
import { comparePrereleases, readVersion } from "../utils/version.util.js";

/**
 * Names the highest part in which two versions differ.
 *
 * `"major"`, `"minor"` and `"patch"` compare the numbers; a difference in a
 * fourth number is `"patch"`. `"prerelease"` means the numbers are equal and
 * the pre-releases are not. Equal versions give `undefined`, and build data is
 * ignored. Text that is not a version also gives `undefined`; use
 * `compareVersions` to tell the two apart. Nothing throws.
 *
 * This is simpler than `diff` of the npm package `semver`: there is no
 * `premajor`, `preminor` or `prepatch`, and `1.0.0-rc.1` to `1.0.0` is
 * `"prerelease"`, not `"major"`.
 *
 * @example
 * getVersionDifference({ first: "1.2.3", second: "2.0.0" }) // "major"
 * getVersionDifference({ first: "1.2.3", second: "1.3.0-beta.0" }) // "minor"
 * getVersionDifference({ first: "1.0.0-rc.1", second: "1.0.0" }) // "prerelease"
 * getVersionDifference({ first: "1.0.0+1", second: "1.0.0+2" }) // undefined
 * @see {@link compareVersions} Says which version is the higher.
 * @see {@link incrementVersion} Makes the next version.
 */
export function getVersionDifference({
    first,
    second,
}: GetVersionDifferenceArgumentsType): VersionReleaseType | undefined {
    const firstVersion = readVersion(first);
    const secondVersion = readVersion(second);
    if (firstVersion === undefined || secondVersion === undefined) {
        return undefined;
    }

    const index = firstVersion.numbers.findIndex(
        (value, position) => value !== secondVersion.numbers[position],
    );
    if (index !== -1) {
        return index === 0 ? "major" : index === 1 ? "minor" : "patch";
    }

    return comparePrereleases(
        firstVersion.prerelease,
        secondVersion.prerelease,
    ) === 0
        ? undefined
        : "prerelease";
}
