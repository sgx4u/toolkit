import type {
    PromptArgumentsType,
    ValidateType,
} from "../types/prompt.type.js";

export type PromptPasswordArgumentsType = PromptArgumentsType & {
    /** Checks the answer before it is accepted. */
    validate?: ValidateType<string>;
};
