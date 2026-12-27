export type IsIsoTimeArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * Fractional-second precision Zod requires. `-1` is minutes only, `0`
     * is whole seconds, `3` is milliseconds. When omitted, seconds and a
     * fraction of any length are optional, as in `z.iso.time()`.
     */
    precision?: number;
};
