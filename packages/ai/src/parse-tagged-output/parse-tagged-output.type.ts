/** Arguments of `parseTaggedOutput`. */
export type ParseTaggedOutputArgumentsType = {
    /** The whole reply of the model. */
    text: string;
    /** The tag names to read, such as `["answer"]`. */
    tags: readonly string[];
};

/** One tagged block of a reply. */
export type TaggedBlockType = {
    /** The name of its tag. */
    tag: string;
    /** What it holds, without the white space around it. */
    text: string;
    /** `false` when the reply ended before the closing tag. */
    isClosed: boolean;
};
