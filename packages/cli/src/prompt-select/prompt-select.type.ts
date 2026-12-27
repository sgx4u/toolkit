import type {
    PromptArgumentsType,
    PromptOptionType,
} from "../types/prompt.type.js";

export type PromptSelectArgumentsType<Value> = PromptArgumentsType & {
    /** The choices, in the order they show. At least one. */
    options: readonly PromptOptionType<Value>[];
    /**
     * The value highlighted at the start: one of the option values, the same
     * object for an object.
     *
     * @defaultValue the first option
     */
    defaultValue?: NoInfer<Value>;
};
