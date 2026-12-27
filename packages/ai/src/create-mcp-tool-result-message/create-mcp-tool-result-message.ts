import type {
    PromptToolMessageType,
    PromptFilePartType,
    PromptImagePartType,
    PromptTextPartType,
} from "../types/prompt-message.type.js";
import {
    createReadError,
    requireNode,
    requireText,
} from "../utils/read.util.js";
import type {
    CreateMcpToolResultMessageArgumentsType,
    McpToolResultType,
} from "./create-mcp-tool-result-message.type.js";

/** How errors name this function. */
const functionName = "createMcpToolResultMessage";

/** A part a block can become. */
type PartType = PromptTextPartType | PromptImagePartType | PromptFilePartType;

/**
 * Creates the message that answers a tool call from the result of an MCP
 * `tools/call`.
 *
 * A `text` block and the text of an embedded `resource` become a text part. An
 * `image` block, and an embedded blob with an `image/` type, become an image
 * part. An `audio` block and any other blob become a file part, a blob without
 * a media type as `application/octet-stream`. A `resource_link` becomes the
 * text `name: uri`, since a provider often cannot fetch the URI. The parts keep
 * the order of the blocks, and one text alone is written as a string.
 *
 * `structuredContent` is written as JSON only when there is no block, since a
 * server usually repeats it in a text block. A result with neither gives `""`.
 * `isError: true` is carried to the message. Annotations, `_meta`, the URI of
 * an embedded resource, and the title, description, size and media type of a
 * linked one are left out.
 *
 * `toOpenAiMessages` throws for an image or file part in a tool message, as
 * Chat Completions takes only text there. For that API, take those parts out of
 * `content` and send them in a user message after the tool results.
 * `toAnthropicMessages` throws for audio and for a file that is not a PDF or
 * plain text.
 *
 * Shapes checked against the [MCP tools
 * specification](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
 * on 2026-12-24.
 *
 * @throws {@link RangeError} When `resultType` is not `"complete"`, such as `"input_required"`.
 * @throws {@link RangeError} When a block has another type or the result does not have this shape.
 * @throws {@link TypeError} When `structuredContent` is read and cannot be written as JSON.
 * @example
 * createMcpToolResultMessage({
 *     toolCall: { id: "c1", name: "screenshot" },
 *     result: {
 *         content: [
 *             { type: "text", text: "The home page" },
 *             { type: "image", data: "iVBORw0KGgo=", mimeType: "image/png" },
 *         ],
 *     },
 * })
 * // {
 * //     role: "tool",
 * //     toolCallId: "c1",
 * //     name: "screenshot",
 * //     content: [
 * //         { type: "text", text: "The home page" },
 * //         { type: "image", data: "iVBORw0KGgo=", mediaType: "image/png" },
 * //     ],
 * // }
 * @see {@link createToolResultMessage} For what an ordinary tool returns.
 */
export function createMcpToolResultMessage({
    toolCall,
    result,
}: CreateMcpToolResultMessageArgumentsType): PromptToolMessageType {
    const parts = readBlocks(result);
    const [first] = parts;
    const message: PromptToolMessageType = {
        role: "tool",
        toolCallId: toolCall.id,
        name: toolCall.name,
        content: parts,
    };
    if (first === undefined) {
        message.content = JSON.stringify(result.structuredContent) ?? "";
    } else if (parts.length === 1 && first.type === "text") {
        message.content = first.text;
    }
    if (result.isError) message.isError = true;

    return message;
}

/** The parts of the blocks of a finished result, checked. */
function readBlocks(result: McpToolResultType): PartType[] {
    const { resultType = "complete", content = [] } = requireNode(
        functionName,
        "result",
        result,
    );
    // Another kind of result has no `content`, so it would read as empty.
    if (resultType !== "complete") {
        throw createReadError(
            functionName,
            "result.resultType",
            '"complete"',
            resultType,
        );
    }
    if (!Array.isArray(content)) {
        throw createReadError(
            functionName,
            "result.content",
            "a list",
            content,
        );
    }

    return content.map((block, index) =>
        readBlock(block, `result.content[${index}]`),
    );
}

/** The part of one block, named `path` in errors. */
function readBlock(value: unknown, path: string): PartType {
    const block = requireNode(functionName, path, value);
    const read = (field: string): string =>
        requireText(functionName, `${path}.${field}`, block[field]);
    switch (block["type"]) {
        case "text":
            return { type: "text", text: read("text") };
        case "image":
        case "audio":
            return {
                type: block["type"] === "image" ? "image" : "file",
                data: read("data"),
                mediaType: read("mimeType"),
            };
        case "resource_link":
            return { type: "text", text: `${read("name")}: ${read("uri")}` };
        case "resource":
            return readResource(block["resource"], `${path}.resource`);
        default:
            throw createReadError(
                functionName,
                `${path}.type`,
                "text, image, audio, resource_link or resource",
                block["type"],
            );
    }
}

/** The part of the content of an embedded resource. */
function readResource(value: unknown, path: string): PartType {
    const { text, blob, mimeType } = requireNode(functionName, path, value);
    if (typeof text === "string") return { type: "text", text };
    const data = requireText(functionName, `${path}.blob`, blob);
    const mediaType =
        typeof mimeType === "string" ? mimeType : "application/octet-stream";

    return {
        type: mediaType.startsWith("image/") ? "image" : "file",
        data,
        mediaType,
    };
}
