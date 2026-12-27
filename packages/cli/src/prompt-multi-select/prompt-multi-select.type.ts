import type {
    PromptArgumentsType,
    PromptOptionType,
    ValidateType,
} from "../types/prompt.type.js";

export type PromptMultiSelectArgumentsType<Value> = PromptArgumentsType & {
    /** The choices, in the order they show. At least one. */
    options: readonly PromptOptionType<Value>[];
    /**
     * The values chosen at the start: each one of the option values, the same
     * object for an object.
     *
     * @defaultValue `[]`
     */
    defaultValues?: readonly NoInfer<Value>[];
    /** Checks the chosen values before they are accepted. */
    validate?: ValidateType<Value[]>;
};
