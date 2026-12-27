import type { CompareVersionsArgumentsType } from "./compare-versions.type.js";
import { compareReadVersions, readVersion } from "../utils/version.util.js";

/**
 * Says which of two versions is the higher: `-1` when `first` is lower, `0`
 * when they are equal and `1` when `first` is higher.
 *
 * The order is that of SemVer 2.0.0. Numeric parts compare as numbers, a
 * pre-release is lower than its release, and build data is ignored. A version
 * has one to four numeric parts, so `17.2` and `120.0.6099.109` work, and a
 * missing part is 0. A leading `v` is allowed. The result is `undefined` when
 * one of the two is not a version. Spaces, a leading zero such as `24.04`, and
 * a number above the safe integer range are not allowed. Nothing throws.
 *
 * Unlike `compare` of the npm package `semver`, it takes one to four parts and
 * `V`, gives `undefined` instead of throwing, and has no limit on the length of
 * the text.
 *
 * To sort versions, sort a copy with it:
 * `[...versions].sort((first, second) => compareVersions({ first, second }) ?? 0)`.
 * That keeps a sensible order only when every entry is a version.
 *
 * @example
 * compareVersions({ first: "1.9.0", second: "1.10.0" }) // -1
 * compareVersions({ first: "1.0.0", second: "1.0.0-rc.1" }) // 1
 * compareVersions({ first: "17", second: "17.0.0" }) // 0
 * compareVersions({ first: "latest", second: "1.0.0" }) // undefined
 * @see {@link findLatestVersion} Picks the highest version of a list.
 * @see {@link getVersionDifference} Says which part differs.
 * @see {@link satisfiesVersionRange} Tests a version against a range.
 */
export function compareVersions({
    first,
    second,
}: CompareVersionsArgumentsType): -1 | 0 | 1 | undefined {
    const firstVersion = readVersion(first);
    const secondVersion = readVersion(second);
    if (firstVersion === undefined || secondVersion === undefined) {
        return undefined;
    }

    return compareReadVersions(firstVersion, secondVersion);
}
