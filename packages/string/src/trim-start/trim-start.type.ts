export type TrimStartArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * Graphemes to remove. Omit to remove Unicode whitespace.
     *
     * @defaultValue Unicode whitespace
     */
    characters?: string;
};
