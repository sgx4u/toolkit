import type {
    PromptAssistantMessageType,
    PromptMessageType,
    PromptPartType,
    PromptProviderFieldsType,
    PromptTextPartType,
    PromptToolCallPartType,
    PromptToolMessageType,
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
import type { FromOpenAiResponsesInputArgumentsType } from "./from-openai-responses-input.type.js";

/** How this format is named in provider parts and fields. */
const provider = "openai-responses";

/**
 * Reads the `instructions` and `input` of the OpenAI Responses API, including
 * the `output` items of a reply, into the neutral list.
 *
 * `instructions` and a string `input` become a system and a user message.
 * Assistant messages, `function_call` items and items of other kinds that
 * follow one another become one assistant message, in their order. A
 * `function_call` is a tool call whose id is the `call_id`, and a
 * `function_call_output` is a tool message with the name of its call when the
 * call comes before it. Arguments are parsed, and stay text when they are not
 * JSON or hold an integer too large for a number.
 *
 * An item the neutral shape does not know, such as reasoning, a hosted or
 * custom tool call, an `item_reference` or a message with a refusal, is kept
 * whole as a provider part of the assistant message, also when the app wrote
 * it, such as a `custom_tool_call_output`. An image or a file by id is a
 * provider part of its message. Other fields, such as `id`, `status`, `phase`
 * and the `annotations` of a reply, are kept in `providerFields`, so
 * `toOpenAiResponsesInput` writes them back. The fields of an assistant
 * message item are kept on its text, under `item`. The `filename` of an
 * `input_audio` part, which the format does not list, is such a field and not
 * the `name` of the file.
 *
 * `toOpenAiResponsesInput` writes a system message of plain text at the start
 * into `instructions`, and may write the same content in another form, such as
 * a list of one plain text as a string. A `null` or empty list field is left
 * out. Another provider's converter refuses a provider part, so take those out
 * before you move a chat.
 *
 * Shapes checked against the [Responses
 * reference](https://developers.openai.com/api/reference/resources/responses/methods/create)
 * on 2026-12-23.
 *
 * @throws {@link RangeError} When the request or an item does not have this shape.
 * @example
 * fromOpenAiResponsesInput({
 *     instructions: "Be brief.",
 *     input: [
 *         { type: "function_call", call_id: "c1", name: "add", arguments: '{"a":1}' },
 *         { type: "function_call_output", call_id: "c1", output: "1" },
 *     ],
 * })
 * // [
 * //     { role: "system", content: "Be brief." },
 * //     { role: "assistant", content: [{ type: "toolCall", id: "c1", name: "add", arguments: { a: 1 } }] },
 * //     { role: "tool", toolCallId: "c1", name: "add", content: "1" },
 * // ]
 * @see {@link toOpenAiResponsesInput} Writes this shape.
 * @see {@link fromOpenAiMessages} Reads the shape of Chat Completions.
 * @see {@link fromAnthropicMessages} Reads Anthropic's shape.
 */
export function fromOpenAiResponsesInput(
    request: FromOpenAiResponsesInputArgumentsType,
): PromptMessageType[] {
    const { instructions, items } = readRequest(request);
    const result: PromptMessageType[] = [];
    if (instructions !== undefined) {
        result.push({ role: "system", content: instructions });
    }

    const callNames = new Map<string, string>();
    let parts: PromptPartType[] = [];
    const endAssistant = (): void => {
        if (parts.length > 0) result.push(createAssistant(parts));
        parts = [];
    };
    items.forEach((value, index) => {
        const item = requireNode(
            "fromOpenAiResponsesInput",
            `input[${index}]`,
            value,
        );
        const { type, role } = item;
        const isMessage =
            role !== undefined && (type === undefined || type === "message");
        if (isMessage && role !== "assistant") {
            endAssistant();
            result.push(readInputMessage(item, index));
        } else if (type === "function_call_output") {
            endAssistant();
            result.push(readOutput(item, callNames));
        } else if (isMessage) {
            addAssistantText(item, parts);
        } else if (type === "function_call") {
            parts.push(readCall(item, callNames));
        } else {
            parts.push(readOtherItem(item, index));
        }
    });
    endAssistant();

    return result;
}

/** The two fields, checked, with a string `input` as one user message. */
function readRequest(request: unknown): {
    instructions: string | undefined;
    items: unknown[];
} {
    const node = requireNode("fromOpenAiResponsesInput", "request", request);
    const instructions = node["instructions"] ?? undefined;
    const { input } = node;
    if (instructions !== undefined && typeof instructions !== "string") {
        throw createReadError(
            "fromOpenAiResponsesInput",
            "instructions",
            "a string",
            instructions,
        );
    }
    if (typeof input === "string") {
        return { instructions, items: [{ role: "user", content: input }] };
    }
    if (!Array.isArray(input)) {
        throw createReadError(
            "fromOpenAiResponsesInput",
            "input",
            "a string or a list",
            input,
        );
    }

    return { instructions, items: input };
}

/** An assistant message; one plain text is written as a string. */
function createAssistant(parts: PromptPartType[]): PromptAssistantMessageType {
    const [first] = parts;
    const isPlain =
        parts.length === 1 &&
        first?.type === "text" &&
        first.providerFields === undefined;

    return { role: "assistant", content: isPlain ? first.text : parts };
}

/** A `system`, `developer` or `user` message item. */
function readInputMessage(item: NodeType, index: number): PromptMessageType {
    const { role } = item;
    if (role !== "user" && role !== "system" && role !== "developer") {
        throw createReadError(
            "fromOpenAiResponsesInput",
            `input[${index}].role`,
            "system, developer, user or assistant",
            role,
        );
    }

    const content = readContent(item["content"], role !== "user");

    return {
        role: role === "user" ? "user" : "system",
        content,
        ...keepFields(provider, item, [
            "content",
            ...(role === "developer" ? [] : ["role"]),
        ]),
    } as PromptMessageType;
}

/** A `function_call_output` item, with the name of the call it answers. */
function readOutput(
    item: NodeType,
    callNames: Map<string, string>,
): PromptToolMessageType {
    const id = requireText(
        "fromOpenAiResponsesInput",
        "call_id",
        item["call_id"],
    );
    const name = callNames.get(id);

    return {
        role: "tool",
        toolCallId: id,
        ...(name === undefined ? {} : { name }),
        content: readContent(
            item["output"],
            false,
        ) as PromptToolMessageType["content"],
        ...keepFields(provider, item, ["type", "call_id", "output"]),
    };
}

/**
 * The text of a `content` or `output` field, or its parts. A system message
 * holds only text and provider parts.
 */
function readContent(
    content: unknown,
    isSystem: boolean,
): string | PromptPartType[] {
    if (typeof content === "string") return content;
    if (!Array.isArray(content)) {
        throw createReadError(
            "fromOpenAiResponsesInput",
            "content",
            "a string or a list",
            content,
        );
    }

    return content.map((value) => {
        const part = requireNode("fromOpenAiResponsesInput", "content", value);

        return isSystem && part["type"] !== "input_text"
            ? createProviderPart(part)
            : readContentPart(part);
    });
}

/** One part of the content of a user message or of a tool result. */
function readContentPart(part: NodeType): PromptPartType {
    if (part["type"] === "input_text") return readText(part);
    if (typeof part["file_id"] !== "string") {
        const media = readMedia(part);
        if (media) return media;
    }

    return createProviderPart(part);
}

/** A text part with the other fields of its node. */
function readText(part: NodeType): PromptTextPartType {
    return {
        type: "text",
        text: requireText("fromOpenAiResponsesInput", "text", part["text"]),
        ...keepFields(provider, part, ["type", "text"]),
    };
}

/**
 * The image or file of a part, or nothing when the neutral shape cannot hold
 * it so that it is written back as the same kind of part.
 */
function readMedia(part: NodeType): PromptPartType | undefined {
    const {
        type,
        image_url: image,
        file_url: fileUrl,
        filename,
        detail,
    } = part;
    if (type === "input_image" && typeof image === "string") {
        return {
            type: "image",
            ...(readDataUrl(image) ?? { url: image }),
            ...keepFields(provider, part, [
                "type",
                "image_url",
                ...(detail === "auto" ? ["detail"] : []),
            ]),
        };
    }

    // `input_audio` lists no `filename`, so one stays a field of its own.
    const isAudio = type === "input_audio";
    const name =
        !isAudio && typeof filename === "string" ? { name: filename } : {};
    if (type === "input_file" && typeof fileUrl === "string") {
        return {
            type: "file",
            url: fileUrl,
            ...name,
            ...keepFields(provider, part, ["type", "file_url", "filename"]),
        };
    }

    const url = isAudio ? part["audio_url"] : part["file_data"];
    if ((!isAudio && type !== "input_file") || typeof url !== "string") {
        return undefined;
    }

    const data = readDataUrl(url);
    if (!data || data.mediaType.startsWith("audio/") !== isAudio) {
        return undefined;
    }

    return {
        type: "file",
        ...data,
        ...name,
        ...keepFields(
            provider,
            part,
            isAudio ? ["type", "audio_url"] : ["type", "file_data", "filename"],
        ),
    };
}

/** A part that keeps a node of this format as it is. */
function createProviderPart(node: NodeType): PromptPartType {
    return { type: "provider", provider, value: { ...node } };
}

/**
 * Adds the texts of an assistant message item to `parts`, or the whole item
 * when it holds anything but text. The fields of the item go on its texts
 * under `item`, which also marks a text that must not be joined to the one
 * before it.
 */
function addAssistantText(item: NodeType, parts: PromptPartType[]): void {
    const { content } = item;
    const list =
        typeof content === "string"
            ? [{ type: "output_text", text: content }]
            : content;
    if (!Array.isArray(list) || list.length === 0 || !list.every(isText)) {
        readContent(content, false);
        parts.push(createProviderPart(item));
        return;
    }

    const fields = keepFields(provider, item, ["role", "content"])
        .providerFields?.[provider];
    for (const value of list) {
        const part = readText(value);
        const previous = parts.at(-1);
        const isAfterPlainText =
            previous?.type === "text" && previous.providerFields === undefined;
        if (fields === undefined && !isAfterPlainText) {
            parts.push(part);
            continue;
        }

        const providerFields: PromptProviderFieldsType = {
            [provider]: {
                ...part.providerFields?.[provider],
                item: fields ?? {},
            },
        };
        parts.push({ ...part, providerFields });
    }
}

/** Whether a part of an assistant message is a text. */
function isText(part: unknown): part is NodeType {
    return (
        isNode(part) &&
        (part["type"] === "output_text" || part["type"] === "input_text")
    );
}

/** A `function_call` item, and its name for the result that follows. */
function readCall(
    item: NodeType,
    callNames: Map<string, string>,
): PromptToolCallPartType {
    const id = requireText(
        "fromOpenAiResponsesInput",
        "call_id",
        item["call_id"],
    );
    const name = requireText("fromOpenAiResponsesInput", "name", item["name"]);
    const text = requireText(
        "fromOpenAiResponsesInput",
        "arguments",
        item["arguments"],
    );
    callNames.set(id, name);

    return {
        type: "toolCall",
        id,
        name,
        arguments: parseArguments(text),
        ...keepFields(provider, item, ["type", "call_id", "name", "arguments"]),
    };
}

/** An item kept whole, which has a type or, as a reference, an id. */
function readOtherItem(item: NodeType, index: number): PromptPartType {
    if (typeof item["type"] !== "string" && typeof item["id"] !== "string") {
        throw createReadError(
            "fromOpenAiResponsesInput",
            `input[${index}]`,
            "an item with a role, a type or an id",
            item,
        );
    }

    return createProviderPart(item);
}
