import type {
    PromptAssistantMessageType,
    PromptFilePartType,
    PromptImagePartType,
    PromptMessageType,
    PromptPartType,
    PromptToolCallPartType,
} from "../types/prompt-message.type.js";
import {
    addProviderFields,
    createPartError,
    requireCallId,
    writeArguments,
} from "../utils/message.util.js";
import { isNode } from "../utils/node.util.js";
import type { NodeType } from "../utils/node.util.js";
import type { OpenAiMessageType } from "./to-openai-messages.type.js";

/** The audio types Chat Completions takes, and its name for each. */
const audioFormats: Readonly<Record<string, string>> = {
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
};

/**
 * Converts the message list to the shape of OpenAI Chat Completions, which
 * most OpenAI-compatible servers take.
 *
 * System text stays where it is. An image becomes `image_url`, with Base64 as
 * a `data:` URL. A Base64 file becomes a `file` part, and a WAV or MP3 file
 * `input_audio`. Tool call arguments that are not a string are written as
 * JSON, and a string is sent as it is. `isError` and Gemini signatures have no
 * place here and are left out. A part with no place in this format, such as a
 * reasoning part or a file given by URL, is an error. The `audio` of a reply is
 * written as its `id` alone, which is all a request takes.
 *
 * Shapes checked against the [Chat Completions
 * reference](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)
 * on 2026-12-23.
 *
 * @returns The `messages` field of a request, to cast to the SDK's type.
 * @throws {@link RangeError} When a part has no place in this format.
 * @throws {@link RangeError} When a tool call or result has no id.
 * @example
 * toOpenAiMessages([{ role: "tool", toolCallId: "c1", content: "3" }])
 * // [{ role: "tool", tool_call_id: "c1", content: "3" }]
 * @see {@link fromOpenAiMessages} Reads this shape back.
 * @see {@link toAnthropicMessages} Converts to Anthropic's shape.
 * @see {@link toGeminiContents} Converts to Gemini's shape.
 */
export function toOpenAiMessages(
    messages: readonly PromptMessageType[],
): OpenAiMessageType[] {
    return messages.map(
        (message) => toOpenAiMessage(message) as OpenAiMessageType,
    );
}

/** One message in OpenAI's shape. */
function toOpenAiMessage(message: PromptMessageType): NodeType {
    if (message.role === "assistant") return toAssistantMessage(message);
    const content =
        typeof message.content === "string"
            ? message.content
            : message.content.map((part) => toContentPart(part, message.role));
    const base: NodeType =
        message.role === "tool"
            ? {
                  role: "tool",
                  tool_call_id: requireCallId(
                      "toOpenAiMessages",
                      message.toolCallId,
                  ),
                  content,
              }
            : { role: message.role, content };

    return addProviderFields(base, message, "openai-chat");
}

/** An assistant message with its text and its tool calls. */
function toAssistantMessage(message: PromptAssistantMessageType): NodeType {
    let content: string | NodeType[] | null = null;
    const toolCalls: NodeType[] = [];
    if (typeof message.content === "string") {
        content = message.content;
    } else {
        const parts: PromptPartType[] = [];
        for (const part of message.content) {
            if (part.type === "toolCall") toolCalls.push(toToolCall(part));
            else parts.push(part);
        }

        const [first] = parts;
        if (
            parts.length === 1 &&
            first?.type === "text" &&
            !first.providerFields
        ) {
            content = first.text;
        } else if (parts.length > 0) {
            content = parts.map((part) => toContentPart(part, "assistant"));
        } else if (toolCalls.length === 0) {
            content = "";
        }
    }

    const base: NodeType = { role: "assistant", content };
    if (toolCalls.length > 0) base["tool_calls"] = toolCalls;

    const result = addProviderFields(base, message, "openai-chat");
    const audio = result["audio"];
    // A reply also has the recording itself, which a request does not take.
    if (isNode(audio) && typeof audio["id"] === "string") {
        result["audio"] = { id: audio["id"] };
    }

    return result;
}

/** A part of the `content` list of a message with the given role. */
function toContentPart(part: PromptPartType, role: string): NodeType {
    if (part.type === "provider" && part.provider === "openai-chat") {
        return part.value;
    }
    if (part.type === "text") {
        return addProviderFields(
            { type: "text", text: part.text },
            part,
            "openai-chat",
        );
    }
    if (role === "user" && part.type === "image") {
        return addProviderFields(
            { type: "image_url", image_url: { url: toUrl(part) } },
            part,
            "openai-chat",
        );
    }
    if (role === "user" && part.type === "file" && part.data !== undefined) {
        return toFilePart(part);
    }

    throw createPartError("toOpenAiMessages", part, role);
}

/** The URL of an image: its own, or a `data:` URL of its Base64. */
function toUrl(part: PromptImagePartType | PromptFilePartType): string {
    return part.url ?? `data:${part.mediaType};base64,${part.data}`;
}

/** An `input_audio` part for audio, and a `file` part for anything else. */
function toFilePart(part: PromptFilePartType & { data: string }): NodeType {
    const format = Object.hasOwn(audioFormats, part.mediaType)
        ? audioFormats[part.mediaType]
        : undefined;
    const base: NodeType =
        format === undefined
            ? {
                  type: "file",
                  file: {
                      filename: part.name ?? createFileName(part.mediaType),
                      file_data: toUrl(part),
                  },
              }
            : {
                  type: "input_audio",
                  input_audio: { data: part.data, format },
              };

    return addProviderFields(base, part, "openai-chat");
}

/** A file name for a file that has none, such as `file.pdf`. */
function createFileName(mediaType: string): string {
    return `file.${mediaType.split("/").at(-1)}`;
}

/** A tool call in the `function` or `custom` shape. */
function toToolCall(part: PromptToolCallPartType): NodeType {
    const fields = part.providerFields?.["openai-chat"];
    const text = writeArguments(part.arguments);
    const isCustom = isNode(fields) && fields["type"] === "custom";

    return {
        ...fields,
        id: requireCallId("toOpenAiMessages", part.id),
        ...(isCustom
            ? { type: "custom", custom: { name: part.name, input: text } }
            : {
                  type: "function",
                  function: { name: part.name, arguments: text },
              }),
    };
}
