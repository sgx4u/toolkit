import type { PromptArgumentsType } from "../types/prompt.type.js";

export type PromptConfirmArgumentsType = PromptArgumentsType & {
    /**
     * The answer of Enter when neither `y` nor `n` was pressed. Without it,
     * Enter alone accepts nothing.
     */
    defaultValue?: boolean;
};
