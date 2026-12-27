export type ParseDotenvArgumentsType = {
    /** `.env` text. */
    text: string;
    /**
     * When `true`, `${NAME}` and `$NAME` are replaced from the lines above
     * and from `variables`.
     *
     * @defaultValue false
     */
    expand?: boolean;
    /**
     * Extra names used when `expand` is `true`. An earlier key of the
     * file wins over a name here.
     */
    variables?: Readonly<Record<string, string>>;
};
