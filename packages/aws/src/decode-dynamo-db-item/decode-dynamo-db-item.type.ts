/** The item `decodeDynamoDbItem` reads, and how it gives numbers. */
export type DecodeDynamoDbItemArgumentsType = {
    /**
     * The item in typed JSON, such as `Item` of a `GetItem` answer or
     * `NewImage` of a stream record.
     */
    item: Record<string, unknown>;
    /**
     * `"text"` gives every number, also in a number set, as the text the item
     * holds, so that no digit is lost.
     *
     * @defaultValue numbers as `number`, or `bigint` for a whole number beyond
     * `Number.MAX_SAFE_INTEGER`
     */
    numbers?: "text";
};
