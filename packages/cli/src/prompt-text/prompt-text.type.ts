import type {
    PromptArgumentsType,
    ValidateType,
} from "../types/prompt.type.js";

export type PromptTextArgumentsType = PromptArgumentsType & {
    /**
     * The answer of Enter on an empty field, shown in brackets after the
     * question.
     *
     * @defaultValue `""`
     */
    defaultValue?: string;
    /** Checks the answer, the default included, before it is accepted. */
    validate?: ValidateType<string>;
};
