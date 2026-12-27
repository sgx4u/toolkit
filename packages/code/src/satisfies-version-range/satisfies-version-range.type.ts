/** Arguments of {@link satisfiesVersionRange}. */
export type SatisfiesVersionRangeArgumentsType = {
    /** The version to test, with one to four numeric parts. */
    version: string;
    /** A range in npm syntax, such as `"^1.2.0 || >=3"`. */
    range: string;
    /**
     * Lets a pre-release fit by its place in the order, also when the range
     * does not name a pre-release of the same version.
     *
     * @defaultValue false
     */
    includePrereleases?: boolean;
};
