import type {
    PromptProviderFieldsType,
    PromptToolMessageType,
} from "../types/prompt-message.type.js";
import { assertNonNegativeInteger } from "../utils/assert.util.js";
import { getToolCalls } from "../utils/message.util.js";
import { isNode } from "../utils/node.util.js";
import type {
    ClearedToolResultsType,
    ClearOldToolResultsArgumentsType,
} from "./clear-old-tool-results.type.js";

/**
 * Replaces the content of all but the newest tool results with a short
 * placeholder, to make room in a long agent loop.
 *
 * Only the content of a `tool` message changes, so every call keeps its
 * result. A cleared message keeps its id, name, `isError` and other
 * `providerFields`, such as `cache_control`; images, files and provider parts
 * in it go with the content, and so does a field in `providerFields` that
 * would be written in place of the content. A result whose content is already
 * the placeholder is not counted again, so a second call with the same
 * arguments changes nothing and a cached prompt stays valid until a newer
 * result arrives.
 *
 * A result that is not a `tool` message stays as it is, such as that of a
 * hosted or custom tool that `fromOpenAiResponsesInput` keeps as a provider
 * part. The input is not changed, and messages that are not cleared are the
 * same objects.
 *
 * @throws {@link RangeError} When `keepLast` is not a non-negative integer.
 * @example
 * clearOldToolResults({
 *     messages: [
 *         { role: "tool", toolCallId: "c1", content: "a long page" },
 *         { role: "tool", toolCallId: "c2", content: "3" },
 *     ],
 *     keepLast: 1,
 * })
 * // {
 * //     messages: [
 * //         { role: "tool", toolCallId: "c1", content: "[Old tool result cleared]" },
 * //         { role: "tool", toolCallId: "c2", content: "3" },
 * //     ],
 * //     clearedCount: 1,
 * // }
 * @see {@link compactMessages} Replaces old turns with a summary.
 * @see {@link countMessageTokens} Counts a list.
 */
export function clearOldToolResults({
    messages,
    keepLast,
    placeholder = "[Old tool result cleared]",
    keepTools = [],
}: ClearOldToolResultsArgumentsType): ClearedToolResultsType {
    assertNonNegativeInteger({
        functionName: "clearOldToolResults",
        name: "keepLast",
        value: keepLast,
    });
    let older = -keepLast;
    for (const { role } of messages) if (role === "tool") older += 1;

    const kept = new Set(keepTools);
    const callNames = new Map<string | undefined, string>();
    let clearedCount = 0;
    const result = messages.map((message) => {
        for (const { id, name } of getToolCalls(message)) {
            callNames.set(id, name);
        }

        if (message.role !== "tool") return message;

        const name = message.name ?? callNames.get(message.toolCallId);
        const isOld = older > 0;
        older -= 1;
        if (!isOld || message.content === placeholder || kept.has(name!)) {
            return message;
        }

        clearedCount += 1;

        return clearResult(message, placeholder);
    });

    return { messages: result, clearedCount };
}

/** The message with the placeholder as its whole content. */
function clearResult(
    message: PromptToolMessageType,
    placeholder: string,
): PromptToolMessageType {
    const { providerFields, ...rest } = message;
    const cleared: PromptToolMessageType = { ...rest, content: placeholder };
    if (providerFields) {
        cleared.providerFields = removeContentFields(providerFields);
    }

    return cleared;
}

/**
 * A copy of the fields without those a converter would write in place of the
 * content of a result.
 */
function removeContentFields(
    fields: PromptProviderFieldsType,
): PromptProviderFieldsType {
    const result = { ...fields };
    for (const [provider, key] of [
        ["openai-chat", "content"],
        ["openai-responses", "output"],
        ["anthropic", "content"],
    ] as const) {
        if (result[provider]) {
            const { [key]: omitted, ...others } = result[provider];
            void omitted;
            result[provider] = others;
        }
    }

    const response = result.gemini?.["functionResponse"];
    if (isNode(response)) {
        const { response: omitted, parts, ...others } = response;
        void omitted;
        void parts;
        result.gemini = { ...result.gemini, functionResponse: others };
    }

    return result;
}
