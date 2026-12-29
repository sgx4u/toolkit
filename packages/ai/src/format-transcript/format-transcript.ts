import type {
    PromptMessageType,
    PromptPartType,
} from "../types/prompt-message.type.js";
import { escapeAttribute, escapeTags } from "../utils/escape.util.js";
import {
    getCallKey,
    getParts,
    getToolCalls,
    writeArguments,
} from "../utils/message.util.js";
import type { FormatTranscriptArgumentsType } from "./format-transcript.type.js";

/**
 * Writes a message list as one readable text with a tagged block per message,
 * for a model to read as data, such as to summarize or judge a chat.
 *
 * A block is `<system>`, `<user>`, `<assistant>` or `<tool_result>`, which has
 * the name of its tool, when the message or an earlier call gives it, and
 * `error="true"` for a failed one. A tool call is a `<tool_call>` with its
 * arguments as JSON, or as they are when they are a string. An image or a file
 * is an empty tag with its media type and file name; its URL and Base64 are not
 * written. A provider part is an empty `<provider_part>` with the `type` of
 * its value; nothing else in it is written. Signatures and `providerFields`
 * are not written. Text parts that follow one another are on lines of their
 * own.
 *
 * Text, arguments and reasoning are escaped as `wrapUntrustedText` escapes
 * them, so they cannot close a block or forge one. This lowers the risk of
 * prompt injection and does not remove it. No messages give `""`.
 *
 * @example
 * formatTranscript({
 *     messages: [
 *         { role: "user", content: "Weather in Pune?" },
 *         { role: "assistant", content: [{ type: "toolCall", id: "c1", name: "weather", arguments: { city: "Pune" } }] },
 *         { role: "tool", toolCallId: "c1", content: "31" },
 *     ],
 * })
 * // '<user>\nWeather in Pune?\n</user>\n<assistant>\n<tool_call name="weather">{"city":"Pune"}</tool_call>\n</assistant>\n<tool_result name="weather">\n31\n</tool_result>'
 * @see {@link compactMessages} Takes a summary of the old messages of a chat.
 * @see {@link formatDocuments} Writes sources as numbered blocks.
 */
export function formatTranscript({
    messages,
    includeReasoning = false,
}: FormatTranscriptArgumentsType): string {
    const callNames = new Map<string, string>();

    return messages
        .map((message) => {
            for (const { id, name } of getToolCalls(message)) {
                callNames.set(getCallKey(id, name), name);
            }

            return writeBlock(message, callNames, includeReasoning);
        })
        .join("\n");
}

/** The block of one message. */
function writeBlock(
    message: PromptMessageType,
    callNames: Map<string, string>,
    includeReasoning: boolean,
): string {
    const body = writeContent(getParts(message.content), includeReasoning);
    if (message.role !== "tool") {
        return `<${message.role}>\n${body}\n</${message.role}>`;
    }

    const name =
        message.name ??
        callNames.get(getCallKey(message.toolCallId, message.name));
    const attributes =
        writeAttribute("name", name) +
        writeAttribute("error", message.isError ? "true" : undefined);

    return `<tool_result${attributes}>\n${body}\n</tool_result>`;
}

/** The lines of the parts of one message. */
function writeContent(
    parts: PromptPartType[],
    includeReasoning: boolean,
): string {
    return parts
        .map((part) => writePart(part, includeReasoning))
        .filter((line) => line !== "")
        .join("\n");
}

/** One part as text, or `""` for one that is left out. */
function writePart(part: PromptPartType, includeReasoning: boolean): string {
    if (part.type === "text") return escapeTags(part.text);
    if (part.type === "toolCall") {
        const text = writeArguments(part.arguments);
        return `<tool_call${writeAttribute("name", part.name)}>${escapeTags(text)}</tool_call>`;
    }
    if (part.type === "reasoning") {
        return includeReasoning && part.text !== ""
            ? `<reasoning>\n${escapeTags(part.text)}\n</reasoning>`
            : "";
    }
    if (part.type === "provider") {
        const { type } = part.value;
        return `<provider_part${writeAttribute("type", typeof type === "string" ? type : undefined)} />`;
    }

    const name = part.type === "file" ? part.name : undefined;

    return `<${part.type}${writeAttribute("type", part.mediaType)}${writeAttribute("name", name)} />`;
}

/** An attribute with its value escaped, or `""` without a value. */
function writeAttribute(name: string, value: string | undefined): string {
    return value === undefined ? "" : ` ${name}="${escapeAttribute(value)}"`;
}
