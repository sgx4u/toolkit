/** What one section of a prompt asks for. */
export type TokenBudgetSectionType = {
    /** The tokens the section would use with no limit. */
    tokens: number;
    /**
     * A higher number is served first.
     *
     * @defaultValue `0`
     */
    priority?: number;
    /**
     * The fewest tokens that are of any use. A section that would get less
     * than both this and its `tokens` gets `0`.
     *
     * @defaultValue `0`
     */
    minTokens?: number;
    /**
     * The most tokens the section may get.
     *
     * @defaultValue no limit
     */
    maxTokens?: number;
};

/** Arguments of `allocateTokenBudget`. */
export type AllocateTokenBudgetArgumentsType<Name extends string> = {
    /** The tokens to share. */
    maxTokens: number;
    /** The sections by name. */
    sections: Record<Name, TokenBudgetSectionType>;
};
