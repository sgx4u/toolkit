import type { MissingPartType } from "../types/missing-part.type.js";

export type GetSubstringBeforeLastArgumentsType = {
    /** Text to search. */
    text: string;
    /** The last match is the cut. */
    separator: string;
    /**
     * `"empty"` returns `""`. `"whole"` returns `text`.
     *
     * @defaultValue `"empty"`
     */
    missing?: MissingPartType;
};
