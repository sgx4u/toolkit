/** One change made to a schema, or one limit the provider may reject it for. */
export type ToolSchemaWarningType = {
    /** JSON Pointer to the keyword, or `""` for the whole schema. */
    path: string;
    /**
     * The JSON Schema keyword, or `"nesting"`, `"name"`, `"schema"` or
     * `"isParallelAllowed"`.
     */
    keyword: string;
    /**
     * `"dropped"` removed the keyword, `"described"` removed it and wrote its
     * rule into `description`, `"rewritten"` wrote it another way, and
     * `"warned"` changed nothing.
     */
    action: "dropped" | "described" | "rewritten" | "warned";
    /** What happened, in plain words. */
    message: string;
};
