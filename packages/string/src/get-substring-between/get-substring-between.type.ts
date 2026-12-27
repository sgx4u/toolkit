import type { MissingPartType } from "../types/missing-part.type.js";

export type GetSubstringBetweenArgumentsType = {
    /** Text to search. */
    text: string;
    /** The first occurrence opens the range. */
    start: string;
    /** The first occurrence after `start` closes the range. */
    end: string;
    /**
     * Used when either marker is absent.
     *
     * @defaultValue `"empty"`
     */
    missing?: MissingPartType;
};
