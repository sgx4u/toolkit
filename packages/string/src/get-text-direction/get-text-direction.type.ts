/** How `getTextDirection` chooses `"ltr"` or `"rtl"`. */
export type TextDirectionRuleType = "first" | "majority";

/** A resolved direction, or no strong character. */
export type TextDirectionType = "ltr" | "rtl";

export type GetTextDirectionArgumentsType = {
    /** Text to read. */
    text: string;
    /**
     * `"first"` uses the first strong character, as Unicode P2 and HTML
     * `dir="auto"` do. `"majority"` counts strong characters and uses the
     * larger side; a tie uses the first strong character.
     *
     * @defaultValue `"first"`
     */
    rule?: TextDirectionRuleType;
};
