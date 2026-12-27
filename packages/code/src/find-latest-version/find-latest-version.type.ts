/** Arguments of {@link findLatestVersion}. */
export type FindLatestVersionArgumentsType = {
    /** Versions, such as the tags of a repository. Other text is skipped. */
    versions: readonly string[];
    /**
     * A range in npm syntax that the result must fit. Every release fits the
     * empty one.
     *
     * @defaultValue ""
     */
    range?: string;
    /**
     * Lets a pre-release be the result when the range does not name one of the
     * same version.
     *
     * @defaultValue false
     */
    includePrereleases?: boolean;
};
