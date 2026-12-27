/** The parts of a SemVer 2.0.0 version. */
export type VersionType = {
    /** Goes up for a change that breaks callers. */
    major: number;
    /** Goes up for an addition that keeps callers working. */
    minor: number;
    /** Goes up for a fix. */
    patch: number;
    /**
     * The identifiers after `-`, such as `["beta", 1]`. A numeric identifier is
     * a number. Empty for a release.
     */
    prerelease: (string | number)[];
    /** The identifiers after `+`, as written. Empty when there are none. */
    build: string[];
};
