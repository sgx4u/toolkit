export type IsIsoDateTimeArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * When `true`, a numeric offset such as `+02:00` is accepted, as in
     * `z.iso.datetime({ offset: true })`. `Z` is still accepted. Offsets
     * without a colon, such as `+02` or `+0200`, stay rejected.
     *
     * @defaultValue false
     */
    offset?: boolean;
    /**
     * When `true`, a date and time with no zone is accepted, as in
     * `z.iso.datetime({ local: true })`. Seconds may be omitted on that
     * unqualified form.
     *
     * @defaultValue false
     */
    local?: boolean;
    /**
     * Fractional-second precision Zod requires. `-1` is minutes only, `0`
     * is whole seconds, `3` is milliseconds. When omitted, seconds are
     * required wherever `Z` or an offset is present, and a fraction of
     * any length is allowed.
     */
    precision?: number;
};
