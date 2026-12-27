/** The code to fence and its language. */
export type FormatCodeBlockArgumentsType = {
    /** The code, written as it is. */
    code: string;
    /**
     * The language tag after the opening fence, such as `ts` or `diff`.
     *
     * @defaultValue no tag
     */
    language?: string;
};
