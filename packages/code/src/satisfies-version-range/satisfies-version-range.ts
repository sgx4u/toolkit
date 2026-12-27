import type { SatisfiesVersionRangeArgumentsType } from "./satisfies-version-range.type.js";
import { isInRange, readRange } from "../utils/range.util.js";
import { readVersion } from "../utils/version.util.js";

/**
 * Reports whether a version fits a range written as in a `package.json`.
 *
 * The range has comparators (`>=1.2.0`), `^`, `~`, partial and `x` versions
 * (`1.2`, `1.x`, `*`), hyphen ranges (`1.2.0 - 2.0.0`), spaces for "and" and
 * `||` for "or". An empty range, also an empty side of `||`, fits every
 * release. A pre-release fits only when the range names a pre-release of the
 * same version, or with `includePrereleases`. A version that is not one gives
 * `false`.
 *
 * It answers as `satisfies` of the npm package `semver` does, except for this:
 *
 * - A version may have one to four numeric parts, so `17.2` can fit. A missing
 *   part is 0, and a fourth part counts: `1.2.3.1` is above `1.2.3`. Only the
 *   first three say whether a pre-release is one of the same version.
 * - A leading `V` is allowed, also in a range, and a version has no limit on
 *   its length. Spaces around a version, and a number in a pre-release above
 *   the safe integer range, give `false`; such a number in a range is not
 *   valid.
 * - A range that is not valid throws instead of giving `false`.
 * - A range takes one operator and at most one `v` before a version. `^=1.2`,
 *   `v =1.2` and `>=v v1` are not valid.
 * - A partial or `x` version takes no pre-release and no build data, so
 *   `1.2.x-beta` is not valid, and no number follows an `x`, as in `^1.x.3`.
 * - Build data may only follow a full version, and a stray `*` or `+`, as in
 *   `1.2.3*`, is not valid; `semver` removes them.
 * - `>=0.0.0` is a bound like any other, so no pre-release of `0.0.0` fits it;
 *   `semver` drops it. Without `includePrereleases` the same holds for `0`,
 *   `0.x` and `~0`, which stand for it.
 * - Each side of `||` counts by itself; `semver` reads all of
 *   `* || 1.0.0-rc` as `*`.
 *
 * @throws {@link RangeError} When `range` is not a range.
 * @example
 * satisfiesVersionRange({ version: "1.4.0", range: "^1.2.0 || >=3" }) // true
 * satisfiesVersionRange({ version: "0.3.0", range: "^0.2.3" }) // false
 * satisfiesVersionRange({ version: "2.0.0-rc.1", range: ">=1.0.0" }) // false
 * satisfiesVersionRange({ version: "2.0.0-rc.1", range: ">=1.0.0", includePrereleases: true }) // true
 * @see {@link findLatestVersion} Picks the highest version that fits.
 * @see {@link compareVersions} Orders two versions.
 */
export function satisfiesVersionRange({
    version,
    range,
    includePrereleases = false,
}: SatisfiesVersionRangeArgumentsType): boolean {
    const readBounds = readRange(
        range,
        includePrereleases,
        "satisfiesVersionRange",
    );
    const read = readVersion(version);

    return (
        read !== undefined && isInRange(read, readBounds, includePrereleases)
    );
}
