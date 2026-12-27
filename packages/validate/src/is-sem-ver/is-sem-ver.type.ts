export type IsSemVerArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * When `true`, one leading `v` or `V` is accepted.
     *
     * @defaultValue false
     */
    allowPrefixV?: boolean;
};
