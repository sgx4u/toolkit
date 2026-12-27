/** Arguments of `stripReasoningBlocks`. */
export type StripReasoningBlocksArgumentsType = {
    /** The reply of the model. */
    text: string;
    /**
     * The tag names of reasoning blocks.
     *
     * @defaultValue `["think", "thinking", "reasoning"]`
     */
    tags?: readonly string[];
};
