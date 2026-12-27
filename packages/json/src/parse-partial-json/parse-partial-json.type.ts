/** What `parsePartialJson` read. */
export type PartialJsonType = {
    /** The value as far as the text goes. */
    value: unknown;
    /**
     * `true` when the value closed, so more text cannot change it. A bare number
     * such as `12` counts as closed, though more digits could still follow.
     */
    complete: boolean;
};
