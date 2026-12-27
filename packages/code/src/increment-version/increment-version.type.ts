/** The part of a version that a release changes. */
export type VersionReleaseType = "major" | "minor" | "patch" | "prerelease";

/** Arguments of {@link incrementVersion}. */
export type IncrementVersionArgumentsType = {
    /** A SemVer 2.0.0 version with three numeric parts. */
    version: string;
    /**
     * `"major"`, `"minor"` and `"patch"` make the next version of that size.
     * `"prerelease"` makes the next pre-release.
     */
    release: VersionReleaseType;
    /**
     * Makes the result a pre-release with this name, such as `"beta"`. One or
     * more pre-release identifiers with dots between them.
     */
    prereleaseName?: string;
};
