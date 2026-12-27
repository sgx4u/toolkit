/** The two fields of a Responses request that hold the conversation. */
export type FromOpenAiResponsesInputArgumentsType = {
    /** The `instructions` of the request. `null` counts as absent. */
    instructions?: string | null;
    /**
     * The `input` of the request, as items or as the one text of a user. The
     * `output` items of a reply are items too.
     */
    input: string | readonly object[];
};
