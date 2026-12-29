import type { LlmProviderType } from "../types/llm-provider.type.js";
import type { ToolSchemaWarningType } from "../types/tool-schema-warning.type.js";
import type {
    ToolChoiceByProviderType,
    ToToolChoiceArgumentsType,
    ToToolChoiceResultType,
} from "./to-tool-choice.type.js";

type ChoiceType = ToToolChoiceArgumentsType<LlmProviderType>["choice"];

const builders: {
    [Provider in LlmProviderType]: (
        choice: ChoiceType,
        isParallelAllowed: boolean | undefined,
    ) => ToolChoiceByProviderType[Provider];
} = {
    openai: toResponsesFields,
    "openai-chat": toChatFields,
    anthropic: toAnthropicFields,
    gemini: toGeminiFields,
};

/**
 * Builds the request fields that say whether a model may, must or must not
 * call a tool, or must call a named one, and whether it may call several in
 * one reply.
 *
 * `fields` is spread into the request: `tool_choice` and
 * `parallel_tool_calls` for both OpenAI APIs, `tool_choice` for Anthropic,
 * where `isParallelAllowed` is written inverted as
 * `disable_parallel_tool_use`, and `toolConfig` for Gemini, as its REST
 * request names it. Anthropic takes no parallel setting with `"none"`, so none
 * is sent. Gemini has none at all, so `false` adds a warning unless the choice
 * is `"none"`. The name is not checked against the tools of the request.
 *
 * Anthropic refuses `"required"` and a named tool on some models, and on the
 * others while manual extended thinking is on. This function sees neither:
 * send `"auto"` there. Limiting the choice to several named tools is not
 * covered. The field names follow the providers' documentation of 2026-12-24:
 * https://developers.openai.com/api/docs/guides/function-calling,
 * https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools,
 * https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use
 * and https://ai.google.dev/api/caching#ToolConfig.
 *
 * @example
 * toToolChoice({ choice: { name: "get_weather" }, provider: "openai-chat" })
 * // { fields: { tool_choice: { type: "function", function: { name: "get_weather" } } }, warnings: [] }
 * @example
 * toToolChoice({ choice: "required", isParallelAllowed: false, provider: "anthropic" }).fields
 * // { tool_choice: { type: "any", disable_parallel_tool_use: true } }
 * @see {@link toTool} Builds the tools the choice is about.
 */
export function toToolChoice<Provider extends LlmProviderType>({
    choice,
    isParallelAllowed,
    provider,
}: ToToolChoiceArgumentsType<Provider>): ToToolChoiceResultType<Provider> {
    const fields = builders[provider](
        choice,
        isParallelAllowed,
    ) as ToolChoiceByProviderType[Provider];
    const warnings: ToolSchemaWarningType[] = [];
    if (
        provider === "gemini" &&
        isParallelAllowed === false &&
        choice !== "none"
    ) {
        warnings.push({
            path: "",
            keyword: "isParallelAllowed",
            action: "dropped",
            message: "Gemini has no setting that stops parallel tool calls.",
        });
    }

    return { fields, warnings };
}

/** The fields of the OpenAI Responses API. */
function toResponsesFields(
    choice: ChoiceType,
    isParallelAllowed: boolean | undefined,
): ToolChoiceByProviderType["openai"] {
    return {
        tool_choice:
            typeof choice === "string"
                ? choice
                : { type: "function", name: choice.name },
        ...toParallelField(isParallelAllowed),
    };
}

/** The fields of Chat Completions. */
function toChatFields(
    choice: ChoiceType,
    isParallelAllowed: boolean | undefined,
): ToolChoiceByProviderType["openai-chat"] {
    return {
        tool_choice:
            typeof choice === "string"
                ? choice
                : { type: "function", function: { name: choice.name } },
        ...toParallelField(isParallelAllowed),
    };
}

/** The parallel setting both OpenAI APIs share, when one is asked for. */
function toParallelField(isParallelAllowed: boolean | undefined): {
    parallel_tool_calls?: boolean;
} {
    return isParallelAllowed === undefined
        ? {}
        : { parallel_tool_calls: isParallelAllowed };
}

/** The field of the Anthropic Messages API. */
function toAnthropicFields(
    choice: ChoiceType,
    isParallelAllowed: boolean | undefined,
): ToolChoiceByProviderType["anthropic"] {
    if (choice === "none") return { tool_choice: { type: "none" } };
    const parallel =
        isParallelAllowed === undefined
            ? {}
            : { disable_parallel_tool_use: !isParallelAllowed };
    if (typeof choice !== "string") {
        return {
            tool_choice: { type: "tool", name: choice.name, ...parallel },
        };
    }

    const type = choice === "required" ? "any" : "auto";

    return { tool_choice: { type, ...parallel } };
}

/** The field of Gemini `generateContent`. */
function toGeminiFields(
    choice: ChoiceType,
): ToolChoiceByProviderType["gemini"] {
    const modes = { auto: "AUTO", none: "NONE", required: "ANY" } as const;

    return {
        toolConfig: {
            functionCallingConfig:
                typeof choice === "string"
                    ? { mode: modes[choice] }
                    : { mode: "ANY", allowedFunctionNames: [choice.name] },
        },
    };
}
