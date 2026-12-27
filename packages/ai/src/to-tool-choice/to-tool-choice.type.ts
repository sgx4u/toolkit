import type { LlmProviderType } from "../types/llm-provider.type.js";
import type { ToolSchemaWarningType } from "../types/tool-schema-warning.type.js";

/** The request fields each provider reads the tool choice from. */
export type ToolChoiceByProviderType = {
    /** Fields of an OpenAI Responses API request. */
    openai: {
        tool_choice:
            "auto" | "none" | "required" | { type: "function"; name: string };
        parallel_tool_calls?: boolean;
    };
    /** Fields of a Chat Completions request. */
    "openai-chat": {
        tool_choice:
            | "auto"
            | "none"
            | "required"
            | { type: "function"; function: { name: string } };
        parallel_tool_calls?: boolean;
    };
    /** A field of an Anthropic Messages API request. */
    anthropic: {
        tool_choice:
            | { type: "none" }
            | { type: "auto" | "any"; disable_parallel_tool_use?: boolean }
            | {
                  type: "tool";
                  name: string;
                  disable_parallel_tool_use?: boolean;
              };
    };
    /** A field of a Gemini `generateContent` request. */
    gemini: {
        toolConfig: {
            functionCallingConfig: {
                mode: "AUTO" | "ANY" | "NONE";
                allowedFunctionNames?: string[];
            };
        };
    };
};

/** Arguments of `toToolChoice`. */
export type ToToolChoiceArgumentsType<Provider extends LlmProviderType> = {
    /**
     * `"auto"` the model decides, `"none"` it calls no tool, `"required"` it
     * calls at least one, and `{ name }` it calls the tool of that name.
     */
    choice: "auto" | "none" | "required" | { name: string };
    /**
     * Whether one reply may call several tools. Gemini has no such setting,
     * and `false` adds a warning for it.
     *
     * @defaultValue none, and no field is sent
     */
    isParallelAllowed?: boolean;
    /** The API the request goes to. */
    provider: Provider;
};

/** The fields of a tool choice and what the provider could not take. */
export type ToToolChoiceResultType<Provider extends LlmProviderType> = {
    /** The fields to spread into the request. */
    fields: ToolChoiceByProviderType[Provider];
    /** What was left out, or `[]`. */
    warnings: ToolSchemaWarningType[];
};
