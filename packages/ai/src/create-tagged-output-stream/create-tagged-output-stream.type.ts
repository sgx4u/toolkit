/** Arguments of `createTaggedOutputStream`. */
export type CreateTaggedOutputStreamArgumentsType = {
    /** The tag names to read, such as `["think", "answer"]`. */
    tags: readonly string[];
};

/** A piece of a streamed reply. */
export type TaggedOutputPartType = {
    /** The tag the text is inside, or `undefined` outside every named tag. */
    tag: string | undefined;
    /** The text, without the tags. */
    text: string;
};
