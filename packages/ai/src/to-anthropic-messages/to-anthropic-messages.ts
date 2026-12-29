import { decodeBase64 } from "@sgx4u/string";
import type {
    PromptFilePartType,
    PromptImagePartType,
    PromptMessageType,
    PromptPartType,
    PromptSystemMessageType,
    PromptToolMessageType,
} from "../types/prompt-message.type.js";
import {
    addMessageFields,
    addProviderFields,
    createPartError,
    getParts,
    readArgumentsObject,
    requireCallId,
} from "../utils/message.util.js";
import type { NodeType } from "../utils/node.util.js";
import type {
    AnthropicBlockType,
    AnthropicMessageType,
    AnthropicRequestType,
} from "./to-anthropic-messages.type.js";

/**
 * Converts the message list to the `system` and `messages` fields of
 * Anthropic's Messages API.
 *
 * Every system message is moved into `system`, also one in the middle of the
 * chat. Tool results become `tool_result` blocks of a user message.
 * Neighbouring messages of one role are merged, with the tool results first as
 * the API requires. Texts that are empty or only whitespace are left out, since
 * the API refuses them, also one with a signature or fields, and so is a
 * message left with nothing, with its fields. A failed tool result with no
 * content left is written with the content `"Error"`, since the API refuses an
 * empty one. A file must be a PDF or plain text, and by URL a PDF. Gemini
 * signatures are left out. A part with no place in this format is an error.
 *
 * The format has no place for fields on a message, so the `providerFields` of
 * a message, such as `cache_control`, are written on its last block, or on
 * the last that is not a thinking block. Its string content then becomes a
 * text block.
 *
 * Shapes checked against the [Messages API
 * reference](https://platform.claude.com/docs/en/api/messages) and the [tool
 * result
 * rules](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls)
 * on 2026-12-23.
 *
 * Call arguments given as JSON text are parsed, so an integer too large for a
 * number is rounded.
 *
 * @throws {@link RangeError} When a part has no place in this format.
 * @throws {@link RangeError} When a tool call or result has no id, or its arguments are not an object.
 * @example
 * toAnthropicMessages([
 *     { role: "system", content: "Be brief." },
 *     { role: "user", content: "Hi" },
 * ])
 * // { system: "Be brief.", messages: [{ role: "user", content: "Hi" }] }
 * @see {@link fromAnthropicMessages} Reads this shape back.
 * @see {@link toOpenAiMessages} Converts to OpenAI's shape.
 * @see {@link toGeminiContents} Converts to Gemini's shape.
 */
export function toAnthropicMessages(
    messages: readonly PromptMessageType[],
): AnthropicRequestType {
    const system: PromptSystemMessageType[] = [];
    const result: AnthropicMessageType[] = [];
    for (const message of messages) {
        if (message.role === "system") system.push(message);
        else appendMessage(result, message);
    }
    for (const message of result) {
        if (message.role === "user" && typeof message.content !== "string") {
            // A stable sort: the results move ahead, each group in its order.
            message.content.sort(
                (first, second) =>
                    Number(second.type === "tool_result") -
                    Number(first.type === "tool_result"),
            );
        }
    }

    const text = toSystem(system);

    return text === undefined
        ? { messages: result }
        : { system: text, messages: result };
}

/** Adds a message to the list, joined to the one before when the role is the same. */
function appendMessage(
    result: AnthropicMessageType[],
    message: Exclude<PromptMessageType, PromptSystemMessageType>,
): void {
    const role = message.role === "assistant" ? "assistant" : "user";
    let content: string | AnthropicBlockType[];
    if (message.role === "tool") {
        content = [toToolResult(message)];
    } else if (
        typeof message.content === "string" &&
        !message.providerFields?.anthropic
    ) {
        content = isBlank(message.content) ? "" : message.content;
    } else {
        content = toMessageBlocks(message, message.role);
    }
    if (content.length === 0) return;

    const previous = result.at(-1);
    if (previous?.role !== role) {
        result.push({ role, content });
        return;
    }
    if (typeof previous.content === "string") {
        previous.content = [{ type: "text", text: previous.content }];
    }
    if (typeof content === "string") {
        previous.content.push({ type: "text", text: content });
    } else {
        for (const block of content) previous.content.push(block);
    }
}

/** The `tool_result` block of a tool message. */
function toToolResult(message: PromptToolMessageType): AnthropicBlockType {
    const block: NodeType = {
        type: "tool_result",
        tool_use_id: requireCallId("toAnthropicMessages", message.toolCallId),
    };
    const content =
        typeof message.content === "string"
            ? isBlank(message.content)
                ? ""
                : message.content
            : message.content
                  .filter(hasContent)
                  .map((part) => toBlock(part, "tool"));
    if (content.length > 0) block["content"] = content;
    if (message.isError) {
        block["is_error"] = true;
        block["content"] ??= "Error";
    }

    return addProviderFields(block, message, "anthropic") as AnthropicBlockType;
}

/** Whether a text has nothing but whitespace. */
function isBlank(text: string): boolean {
    return text.trim() === "";
}

/** The blocks of a message, with its own fields on the last that takes them. */
function toMessageBlocks(
    message: PromptMessageType,
    role: string,
): AnthropicBlockType[] {
    const blocks = getParts(message.content)
        .filter(hasContent)
        .map((part) => toBlock(part, role));
    // A thinking block takes no `cache_control`.
    let at = blocks.length - 1;
    while (at > 0 && blocks[at]!.type.endsWith("thinking")) at -= 1;

    return addMessageFields(blocks, message, "anthropic", at);
}

/** Whether a part can be a block: the API refuses a blank text block. */
function hasContent(part: PromptPartType): boolean {
    return part.type !== "text" || !isBlank(part.text);
}

/** The `system` field: the one string, or every text as a block. */
function toSystem(
    messages: PromptSystemMessageType[],
): string | AnthropicBlockType[] | undefined {
    const [first] = messages;
    if (
        messages.length === 1 &&
        typeof first!.content === "string" &&
        !first!.providerFields
    ) {
        return isBlank(first!.content) ? undefined : first!.content;
    }

    const blocks = messages.flatMap((message) =>
        toMessageBlocks(message, "system"),
    );

    return blocks.length === 0 ? undefined : blocks;
}

/** The content block of a part of a message with the given role. */
function toBlock(part: PromptPartType, role: string): AnthropicBlockType {
    const isInput = role === "user" || role === "tool";
    let block: NodeType;
    if (part.type === "provider" && part.provider === "anthropic") {
        return part.value as AnthropicBlockType;
    } else if (part.type === "text") {
        block = { type: "text", text: part.text };
    } else if (isInput && part.type === "image") {
        block = { type: "image", source: toSource(part) };
    } else if (isInput && part.type === "file") {
        block = toDocument(part, role);
    } else if (role === "assistant" && part.type === "toolCall") {
        block = {
            type: "tool_use",
            id: requireCallId("toAnthropicMessages", part.id),
            name: part.name,
            input: readArgumentsObject("toAnthropicMessages", part.arguments),
        };
    } else if (
        role === "assistant" &&
        part.type === "reasoning" &&
        part.provider === "anthropic" &&
        part.signature !== undefined
    ) {
        block = {
            type: "thinking",
            thinking: part.text,
            signature: part.signature,
        };
    } else {
        throw createPartError("toAnthropicMessages", part, role);
    }

    return addProviderFields(block, part, "anthropic") as AnthropicBlockType;
}

/** The `source` of an image or a binary document. */
function toSource(part: PromptImagePartType | PromptFilePartType): NodeType {
    return part.url === undefined
        ? { type: "base64", media_type: part.mediaType, data: part.data }
        : { type: "url", url: part.url };
}

/** The `document` block of a PDF or a plain text file. */
function toDocument(part: PromptFilePartType, role: string): NodeType {
    let source: NodeType | undefined;
    if (part.url !== undefined) {
        if ((part.mediaType ?? "application/pdf") === "application/pdf") {
            source = toSource(part);
        }
    } else if (part.mediaType === "application/pdf") {
        source = toSource(part);
    } else if (part.mediaType === "text/plain") {
        const text = decodeBase64(part.data);
        if (text !== undefined) {
            source = { type: "text", media_type: "text/plain", data: text };
        }
    }
    if (source === undefined) {
        throw createPartError("toAnthropicMessages", part, role);
    }

    return part.name === undefined
        ? { type: "document", source }
        : { type: "document", source, title: part.name };
}
