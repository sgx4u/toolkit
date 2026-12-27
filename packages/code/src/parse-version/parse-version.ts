import type { VersionType } from "./parse-version.type.js";
import { readVersion } from "../utils/version.util.js";

/**
 * Reads a SemVer 2.0.0 version into its parts, or gives `undefined` when the
 * text is not one.
 *
 * The text has three numeric parts, with an optional pre-release and build
 * data. A leading `v` or `V` is allowed, as in a Git tag. Spaces around the
 * version, a leading zero and a number above the safe integer range give
 * `undefined`. Nothing throws.
 *
 * Unlike `parse` of the npm package `semver`, it also allows `V`, does not trim
 * spaces, has no limit on the length of the text and refuses a pre-release
 * number above the safe integer range.
 *
 * @example
 * parseVersion("v1.2.3-beta.1+build.5") // { major: 1, minor: 2, patch: 3, prerelease: ["beta", 1], build: ["build", "5"] }
 * parseVersion("1.2") // undefined
 * @see {@link extractVersion} Finds a version inside other text.
 * @see {@link compareVersions} Orders two versions, also with one to four numbers.
 */
export function parseVersion(text: string): VersionType | undefined {
    const version = readVersion(text);
    if (version?.partCount !== 3) return undefined;

    const [major, minor, patch] = version.numbers;

    return {
        major,
        minor,
        patch,
        prerelease: version.prerelease,
        build: version.build,
    };
}
