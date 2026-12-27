import type { MissingPartType } from "../types/missing-part.type.js";

export type GetSubstringBeforeArgumentsType = {
    /** Text to search. */
    text: string;
    /** The first match is the cut. */
    separator: string;
    /**
     * `"empty"` returns `""`. `"whole"` returns `text`.
     *
     * @defaultValue `"empty"`
     */
    missing?: MissingPartType;
};
