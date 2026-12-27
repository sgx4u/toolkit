/** Arguments of {@link compareVersions}. */
export type CompareVersionsArgumentsType = {
    /** The version on the left, such as `"1.2.3"` or `"v17.2"`. */
    first: string;
    /** The version on the right. */
    second: string;
};
