import type {
    PromptAssistantMessageType,
    PromptMessageType,
    PromptPartType,
    PromptToolCallPartType,
    PromptUserMessageType,
} from "../types/prompt-message.type.js";
import { parseArguments } from "../utils/json.util.js";
import { isNode } from "../utils/node.util.js";
import type { NodeType } from "../utils/node.util.js";
import {
    createReadError,
    keepFields,
    readDataUrl,
    requireNode,
    requireText,
} from "../utils/read.util.js";

/**
 * Reads messages in the shape of OpenAI Chat Completions into the neutral
 * list.
 *
 * A `developer` message is a system message that is written back as
 * `developer`. A `data:` URL of the form `data:<media type>;base64,` becomes
 * Base64 with its media type; one with a parameter, such as `charset`, stays a
 * URL. Tool call arguments are parsed, and stay text when they are not JSON or
 * hold an integer too large for a number. A part the neutral shape does not
 * know, such as a refusal or a file by id, is kept as a provider part, and so
 * is audio in a format other than `wav` and `mp3`, and other fields, such as
 * the `name` of a user, in `providerFields`, so `toOpenAiMessages` writes them
 * back. The `name` of a `tool` message is read into `name` and not written
 * back, as a tool message of this format has no such field. A tool call of a
 * type other than `function` and `custom` is an error; one without a type is a
 * function call. The `annotations` of a reply are left out. The `function` role
 * and `function_call` of the old function calling are not read.
 *
 * Shapes checked against the [Chat Completions
 * reference](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)
 * on 2026-12-23.
 *
 * @throws {@link RangeError} When `messages` is not a list, or a message does not have this shape.
 * @example
 * fromOpenAiMessages([{ role: "developer", content: "Be brief." }])
 * // [{ role: "system", content: "Be brief.", providerFields: { "openai-chat": { role: "developer" } } }]
 * @see {@link toOpenAiMessages} Writes this shape.
 * @see {@link fromAnthropicMessages} Reads Anthropic's shape.
 * @see {@link fromOpenAiResponsesInput} Reads the shape of the Responses API.
 */
export function fromOpenAiMessages(
    messages: readonly object[],
): PromptMessageType[] {
    if (!Array.isArray(messages)) {
        throw createReadError(
            "fromOpenAiMessages",
            "messages",
            "a list",
            messages,
        );
    }

    const callNames = new Map<string, string>();

    return messages.map((value, index) => {
        const message = requireNode(
            "fromOpenAiMessages",
            `messages[${index}]`,
            value,
        );
        const role = message["role"];
        if (role === "assistant") return readAssistant(message, callNames);
        if (role === "tool") return readToolMessage(message, callNames);
        if (role === "system" || role === "developer") {
            const extra = keepFields("openai-chat", message, [
                "content",
                ...(role === "system" ? ["role"] : []),
            ]);
            return {
                role: "system",
                content: readContent(message["content"]),
                ...extra,
            } as PromptMessageType;
        }
        if (role === "user") {
            return {
                role,
                content: readContent(message["content"]),
                ...keepFields("openai-chat", message, ["role", "content"]),
            } as PromptUserMessageType;
        }

        throw createReadError(
            "fromOpenAiMessages",
            `messages[${index}].role`,
            "system, developer, user, assistant or tool",
            role,
        );
    });
}

/** An assistant message, and the names of its calls for their results. */
function readAssistant(
    message: NodeType,
    callNames: Map<string, string>,
): PromptAssistantMessageType {
    if (isNode(message["function_call"])) {
        throw createReadError(
            "fromOpenAiMessages",
            "function_call",
            "absent",
            message["function_call"],
        );
    }

    const content = message["content"] ?? "";
    const calls = message["tool_calls"] ?? [];
    const refusal = message["refusal"];
    if (!Array.isArray(calls)) {
        throw createReadError(
            "fromOpenAiMessages",
            "tool_calls",
            "a list",
            calls,
        );
    }

    let result = readContent(content);
    if (calls.length > 0 || typeof refusal === "string") {
        const parts: PromptPartType[] =
            typeof result === "string"
                ? result === ""
                    ? []
                    : [{ type: "text", text: result }]
                : result;
        if (typeof refusal === "string") {
            parts.push({
                type: "provider",
                provider: "openai-chat",
                value: { type: "refusal", refusal },
            });
        }

        for (const call of calls) parts.push(readToolCall(call, callNames));
        result = parts;
    }

    return {
        role: "assistant",
        content: result,
        ...keepFields("openai-chat", message, [
            "role",
            "content",
            "tool_calls",
            "refusal",
            "annotations",
        ]),
    };
}

/** A `tool` message, with the name of the call it answers. */
function readToolMessage(
    message: NodeType,
    callNames: Map<string, string>,
): PromptMessageType {
    const id = requireText(
        "fromOpenAiMessages",
        "tool_call_id",
        message["tool_call_id"],
    );
    const name =
        typeof message["name"] === "string"
            ? message["name"]
            : callNames.get(id);

    return {
        role: "tool",
        toolCallId: id,
        ...(name === undefined ? {} : { name }),
        content: readContent(message["content"]),
        ...keepFields("openai-chat", message, [
            "role",
            "content",
            "tool_call_id",
            "name",
        ]),
    } as PromptMessageType;
}

/** The text, or the parts of a `content` list. */
function readContent(content: unknown): string | PromptPartType[] {
    if (typeof content === "string") return content;
    if (!Array.isArray(content)) {
        throw createReadError(
            "fromOpenAiMessages",
            "content",
            "a string or a list",
            content,
        );
    }

    return content.map((part) =>
        readContentPart(requireNode("fromOpenAiMessages", "content", part)),
    );
}

/** One part of a `content` list. */
function readContentPart(part: NodeType): PromptPartType {
    const { type, image_url: image, input_audio: audio, file } = part;
    if (type === "text") {
        return {
            type: "text",
            text: requireText("fromOpenAiMessages", "text", part["text"]),
            ...keepFields("openai-chat", part, ["type", "text"]),
        };
    }
    if (type === "image_url" && isNode(image)) {
        const url = requireText("fromOpenAiMessages", "url", image["url"]);
        const { url: _, ...rest } = image;
        return {
            type: "image",
            ...(readDataUrl(url) ?? { url }),
            ...keepFields(
                "openai-chat",
                {
                    ...part,
                    image_url: Object.keys(rest).length > 0 ? rest : null,
                },
                ["type"],
            ),
        };
    }
    if (type === "input_audio" && isNode(audio)) {
        const { format, data } = audio;
        if (format === "wav" || format === "mp3") {
            return {
                type: "file",
                data: requireText("fromOpenAiMessages", "data", data),
                mediaType: format === "mp3" ? "audio/mpeg" : "audio/wav",
                ...keepFields("openai-chat", part, ["type", "input_audio"]),
            };
        }
    }
    if (type === "file" && isNode(file)) {
        const data =
            typeof file["file_data"] === "string"
                ? readDataUrl(file["file_data"])
                : undefined;
        if (data) {
            const name = file["filename"];
            return {
                type: "file",
                ...data,
                ...(typeof name === "string" ? { name } : {}),
                ...keepFields("openai-chat", part, ["type", "file"]),
            };
        }
    }

    return { type: "provider", provider: "openai-chat", value: { ...part } };
}

/** One entry of `tool_calls`. */
function readToolCall(
    value: unknown,
    callNames: Map<string, string>,
): PromptToolCallPartType {
    const call = requireNode("fromOpenAiMessages", "tool_calls", value);
    const id = requireText("fromOpenAiMessages", "id", call["id"]);
    // Some compatible servers leave the type of a function call out.
    const type = call["type"] ?? "function";
    if (type !== "function" && type !== "custom") {
        throw createReadError(
            "fromOpenAiMessages",
            "tool_calls.type",
            "function or custom",
            type,
        );
    }

    const isCustom = type === "custom";
    const key = isCustom ? "custom" : "function";
    const body = requireNode("fromOpenAiMessages", key, call[key]);
    const name = requireText("fromOpenAiMessages", "name", body["name"]);
    const text = requireText(
        "fromOpenAiMessages",
        isCustom ? "input" : "arguments",
        body[isCustom ? "input" : "arguments"],
    );
    callNames.set(id, name);
    const extra = keepFields("openai-chat", call, [
        "id",
        "type",
        "function",
        "custom",
    ]);

    return {
        type: "toolCall",
        id,
        name,
        arguments: isCustom ? text : parseArguments(text),
        ...(isCustom
            ? {
                  providerFields: {
                      "openai-chat": {
                          ...extra.providerFields?.["openai-chat"],
                          type: "custom",
                      },
                  },
              }
            : extra),
    };
}
