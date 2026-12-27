/** The arguments of `updateDotenv`. */
export type UpdateDotenvArgumentsType = {
    /** The text of a `.env` file. */
    text: string;
    /**
     * The values to set, by key. A key with the value `undefined` is removed.
     * A key not named here stays as it is.
     */
    values: Readonly<Record<string, string | undefined>>;
};
