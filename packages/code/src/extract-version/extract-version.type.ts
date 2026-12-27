/** Arguments of {@link extractVersion}. */
export type ExtractVersionArgumentsType = {
    /** Text with a version in it, such as the output of `--version`. */
    text: string;
    /**
     * Keeps a pre-release that follows the numbers with a `-`.
     *
     * @defaultValue false
     */
    includePrerelease?: boolean;
};
