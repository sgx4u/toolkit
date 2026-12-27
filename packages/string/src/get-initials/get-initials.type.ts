import type { LocaleType } from "../types/locale.type.js";

export type GetInitialsArgumentsType = {
    /** The name or phrase whose initials are read. */
    text: string;
    /**
     * How many initials to keep. `NaN` and a negative number are `0`, and a
     * fraction is cut to a whole number.
     *
     * @defaultValue 2
     */
    maximumLength?: number;
    /**
     * A language tag such as `"tr"` or `"en-GB"`, or a list of them. A
     * malformed tag is ignored and the locale-independent rules apply.
     */
    locale?: LocaleType;
};
