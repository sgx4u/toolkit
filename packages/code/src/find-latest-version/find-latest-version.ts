import type { FindLatestVersionArgumentsType } from "./find-latest-version.type.js";
import { isInRange, readRange } from "../utils/range.util.js";
import { compareReadVersions, readVersion } from "../utils/version.util.js";
import type { ReadVersionType } from "../utils/version.util.js";

/**
 * Gives the highest version of a list, as it was written, or `undefined` when
 * none fits.
 *
 * Entries that are not versions are skipped; a version has one to four numeric
 * parts, as for `compareVersions`. Without `range`, every release fits. A
 * pre-release is left out unless the range names one of the same version or
 * `includePrereleases` is on. Of equal versions, such as `1.0.0` and `v1.0.0`,
 * the first one wins. The range is read as `satisfiesVersionRange` reads it.
 *
 * @throws {@link RangeError} When `range` is not a range.
 * @example
 * findLatestVersion({ versions: ["v1.9.0", "v1.10.0", "v2.0.0-rc.1", "nightly"] }) // "v1.10.0"
 * findLatestVersion({ versions: ["1.4.0", "1.5.2", "2.0.0"], range: "^1.0.0" }) // "1.5.2"
 * findLatestVersion({ versions: ["1.0.0"], range: ">=2" }) // undefined
 * @see {@link compareVersions} Orders two versions.
 * @see {@link satisfiesVersionRange} Tests one version against a range.
 */
export function findLatestVersion({
    versions,
    range = "",
    includePrereleases = false,
}: FindLatestVersionArgumentsType): string | undefined {
    const readBounds = readRange(
        range,
        includePrereleases,
        "findLatestVersion",
    );

    let latest: { text: string; version: ReadVersionType } | undefined;
    for (const text of versions) {
        const version = readVersion(text);
        if (
            version !== undefined &&
            isInRange(version, readBounds, includePrereleases) &&
            (latest === undefined ||
                compareReadVersions(version, latest.version) > 0)
        ) {
            latest = { text, version };
        }
    }

    return latest?.text;
}
