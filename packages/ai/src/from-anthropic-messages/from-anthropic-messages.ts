import { encodeBase64 } from "@sgx4u/string";
import type {
    PromptMessageType,
    PromptPartType,
    PromptSourceType,
} from "../types/prompt-message.type.js";
import { isNode } from "../utils/node.util.js";
import type { NodeType } from "../utils/node.util.js";
import {
    createReadError,
    keepFields,
    requireNode,
    requireText,
} from "../utils/read.util.js";
import type { FromAnthropicMessagesArgumentsType } from "./from-anthropic-messages.type.js";

/**
 * Reads the `system` and `messages` of Anthropic's Messages API into the
 * neutral list.
 *
 * Each `tool_result` block becomes a tool message of its own. Thinking blocks
 * keep their signature. A plain text document becomes a Base64 file. A block
 * the neutral shape does not know, such as a redacted thinking block or an
 * image by file id, is kept as a provider part, and other fields, such as
 * `cache_control`, in `providerFields`, so `toAnthropicMessages` writes them
 * back. Other fields of a message itself are left out.
 *
 * Shapes checked against the [Messages API
 * reference](https://platform.claude.com/docs/en/api/messages) on 2026-12-23.
 *
 * @throws {@link RangeError} When the request, a message or a block does not have this shape. A `null` system counts as absent.
 * @example
 * fromAnthropicMessages({ system: "Be brief.", messages: [{ role: "user", content: "Hi" }] })
 * // [{ role: "system", content: "Be brief." }, { role: "user", content: "Hi" }]
 * @see {@link toAnthropicMessages} Writes this shape.
 * @see {@link fromOpenAiMessages} Reads the shape of Chat Completions.
 * @see {@link fromOpenAiResponsesInput} Reads the shape of the Responses API.
 */
export function fromAnthropicMessages(
    request: FromAnthropicMessagesArgumentsType,
): PromptMessageType[] {
    const { system, messages } = readRequest(request);
    const result: PromptMessageType[] = [];
    if (system !== undefined) {
        result.push({
            role: "system",
            content:
                typeof system === "string"
                    ? system
                    : system.map((block) => readBlock(block)),
        } as PromptMessageType);
    }

    const callNames = new Map<string, string>();
    messages.forEach((value, index) => {
        readMessage(value, index, callNames, result);
    });

    return result;
}

/** The two fields, checked; a `null` system counts as absent. */
function readRequest(request: unknown): {
    system: string | unknown[] | undefined;
    messages: unknown[];
} {
    const node = requireNode("fromAnthropicMessages", "request", request);
    const system = node["system"] ?? undefined;
    const { messages } = node;
    if (
        system !== undefined &&
        typeof system !== "string" &&
        !Array.isArray(system)
    ) {
        throw createReadError(
            "fromAnthropicMessages",
            "system",
            "a string or a list",
            system,
        );
    }
    if (!Array.isArray(messages)) {
        throw createReadError(
            "fromAnthropicMessages",
            "messages",
            "a list",
            messages,
        );
    }

    return { system, messages };
}

/** Adds the neutral messages of one Anthropic message to `result`. */
function readMessage(
    value: unknown,
    index: number,
    callNames: Map<string, string>,
    result: PromptMessageType[],
): void {
    const message = requireNode(
        "fromAnthropicMessages",
        `messages[${index}]`,
        value,
    );
    const { role, content } = message;
    if (role !== "user" && role !== "assistant" && role !== "system") {
        throw createReadError(
            "fromAnthropicMessages",
            `messages[${index}].role`,
            "user, assistant or system",
            role,
        );
    }
    if (typeof content === "string") {
        result.push({ role, content });
        return;
    }
    if (!Array.isArray(content)) {
        throw createReadError(
            "fromAnthropicMessages",
            `messages[${index}].content`,
            "a string or a list",
            content,
        );
    }

    let parts: PromptPartType[] = [];
    const flush = (): void => {
        if (parts.length === 0) return;
        result.push({ role, content: parts } as PromptMessageType);
        parts = [];
    };
    for (const block of content) {
        if (isNode(block) && block["type"] === "tool_result") {
            flush();
            result.push(readToolResult(block, callNames));
            continue;
        }

        const part = readBlock(block);
        if (part.type === "toolCall") callNames.set(part.id!, part.name);
        parts.push(part);
    }

    flush();
    if (content.length === 0) result.push({ role, content: [] });
}

/** The tool message of a `tool_result` block. */
function readToolResult(
    block: NodeType,
    callNames: Map<string, string>,
): PromptMessageType {
    const id = requireText(
        "fromAnthropicMessages",
        "tool_use_id",
        block["tool_use_id"],
    );
    const content = block["content"] ?? "";
    if (typeof content !== "string" && !Array.isArray(content)) {
        throw createReadError(
            "fromAnthropicMessages",
            "content",
            "a string or a list",
            content,
        );
    }

    const name = callNames.get(id);

    return {
        role: "tool",
        toolCallId: id,
        ...(name === undefined ? {} : { name }),
        content:
            typeof content === "string"
                ? content
                : content.map((inner) => readBlock(inner)),
        ...(block["is_error"] === true ? { isError: true } : {}),
        ...keepFields("anthropic", block, [
            "type",
            "tool_use_id",
            "content",
            // A value that is not a boolean is kept as it came.
            ...(typeof block["is_error"] === "boolean" ? ["is_error"] : []),
        ]),
    } as PromptMessageType;
}

/** The part of one content block. */
function readBlock(value: unknown): PromptPartType {
    const block = requireNode("fromAnthropicMessages", "block", value);
    const type = requireText("fromAnthropicMessages", "type", block["type"]);
    if (type === "text") {
        return {
            type: "text",
            text: requireText("fromAnthropicMessages", "text", block["text"]),
            ...keepFields("anthropic", block, ["type", "text"]),
        };
    }
    if (type === "tool_use") {
        return {
            type: "toolCall",
            id: requireText("fromAnthropicMessages", "id", block["id"]),
            name: requireText("fromAnthropicMessages", "name", block["name"]),
            arguments: block["input"],
            ...keepFields("anthropic", block, ["type", "id", "name", "input"]),
        };
    }
    if (type === "thinking") {
        return {
            type: "reasoning",
            provider: "anthropic",
            text: requireText(
                "fromAnthropicMessages",
                "thinking",
                block["thinking"],
            ),
            signature: requireText(
                "fromAnthropicMessages",
                "signature",
                block["signature"],
            ),
            ...keepFields("anthropic", block, [
                "type",
                "thinking",
                "signature",
            ]),
        };
    }

    const source = readSource(block["source"]);
    if (source && type === "image") {
        return {
            type: "image",
            ...source,
            ...keepFields("anthropic", block, ["type", "source"]),
        };
    }
    if (source && type === "document") {
        const title = block["title"];
        return {
            type: "file",
            ...source,
            ...(typeof title === "string" ? { name: title } : {}),
            ...keepFields("anthropic", block, ["type", "source", "title"]),
        };
    }

    return { type: "provider", provider: "anthropic", value: { ...block } };
}

/** The URL or Base64 of a `source`, or nothing for one the list cannot hold. */
function readSource(source: unknown): PromptSourceType | undefined {
    if (!isNode(source)) return undefined;
    const { type, url, data, media_type: mediaType } = source;
    if (type === "url" && typeof url === "string") return { url };
    if (typeof data !== "string" || typeof mediaType !== "string") {
        return undefined;
    }
    if (type === "base64") return { data, mediaType };
    if (type === "text") return { data: encodeBase64(data), mediaType };

    return undefined;
}
