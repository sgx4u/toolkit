/** Arguments of `formatPathPattern`. */
export type FormatPathPatternArgumentsType = {
    /**
     * Segments after `/`: text, `:name`, `:name?` and a last `*`.
     */
    pattern: string;
    /**
     * The value of each parameter, and of `*` under the name `*`. A missing
     * optional one and a missing `*` leave their segment out.
     *
     * @defaultValue {}
     */
    parameters?: Readonly<Record<string, string | number | null | undefined>>;
};
