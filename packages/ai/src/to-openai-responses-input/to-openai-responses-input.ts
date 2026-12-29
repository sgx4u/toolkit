import type {
    PromptAssistantMessageType,
    PromptMessageType,
    PromptPartType,
    PromptSystemMessageType,
    PromptTextPartType,
    PromptToolCallPartType,
} from "../types/prompt-message.type.js";
import {
    addProviderFields,
    createPartError,
    getParts,
    requireCallId,
    writeArguments,
} from "../utils/message.util.js";
import type { NodeType } from "../utils/node.util.js";
import type {
    OpenAiResponsesInputType,
    OpenAiResponsesItemType,
} from "./to-openai-responses-input.type.js";

/** How this format is named in provider parts and fields. */
const provider = "openai-responses";

/**
 * Converts the message list to the shape of the OpenAI Responses API.
 *
 * The system messages at the start become `instructions`, joined with an empty
 * line; one that comes later stays where it is as a `system` message. A tool
 * call becomes a `function_call` item and a tool result a
 * `function_call_output` item. A call of a custom tool, as
 * `fromOpenAiMessages` reads one, and its result become `custom_tool_call` and
 * `custom_tool_call_output` items. An image or file is sent by URL, or as a
 * `data:` URL of its Base64, but audio only as Base64, since `input_audio`
 * takes no remote URL. Tool call arguments that are not a string are
 * written as JSON, and a string is sent as it is. `isError` has no place here
 * and is left out, so say in the content that a tool failed. So is the name of
 * audio given as Base64, as `input_audio` lists no file name.
 *
 * Text with `providerFields` of `"openai-responses"` is sent as a part of its
 * own that keeps them, and a system message that has such text stays in
 * `input`. On an assistant text, `item` among them holds the fields of its
 * message item, as `fromOpenAiResponsesInput` keeps them; texts with one item
 * `id` go back into one item. Neighbouring assistant texts without fields are
 * joined as they are, with nothing between them. The fields of an assistant
 * message are written on its text, so a message without text cannot have them.
 *
 * To send a reply back with its reasoning, read its `output` items with
 * `fromOpenAiResponsesInput`. An item that reader does not know is in a
 * provider part of `"openai-responses"`, which is written as it is. A part
 * with no place in this format, such as the reasoning of another provider, is
 * an error.
 *
 * Shapes checked against the [Responses
 * reference](https://developers.openai.com/api/reference/resources/responses/methods/create)
 * on 2026-12-23.
 *
 * @returns The `instructions` and `input` fields of a request, to cast to the
 * SDK's type.
 * @throws {@link RangeError} When a part has no place in this format.
 * @throws {@link RangeError} When a tool call or result has no id.
 * @throws {@link RangeError} When an assistant message without text has fields.
 * @example
 * toOpenAiResponsesInput([
 *     { role: "system", content: "Be brief." },
 *     { role: "user", content: "Hi" },
 * ])
 * // { instructions: "Be brief.", input: [{ role: "user", content: "Hi" }] }
 * @see {@link fromOpenAiResponsesInput} Reads this shape.
 * @see {@link toOpenAiMessages} Converts to the shape of Chat Completions.
 * @see {@link toAnthropicMessages} Converts to Anthropic's shape.
 * @see {@link toGeminiContents} Converts to Gemini's shape.
 */
export function toOpenAiResponsesInput(
    messages: readonly PromptMessageType[],
): OpenAiResponsesInputType {
    const firstTurn = messages.findIndex((message) => !isInstruction(message));
    const count = firstTurn === -1 ? messages.length : firstTurn;
    const instructions = messages
        .slice(0, count)
        .flatMap(({ content }) => getParts(content))
        .map((part) => (part.type === "text" ? part.text : ""))
        .filter((text) => text !== "")
        .join("\n\n");
    const customIds = new Set<unknown>();
    const input = messages
        .slice(count)
        .flatMap((message) =>
            toItems(message, customIds),
        ) as OpenAiResponsesItemType[];

    return instructions === "" ? { input } : { instructions, input };
}

/** Whether a message is a system message of plain text. */
function isInstruction(
    message: PromptMessageType,
): message is PromptSystemMessageType {
    return (
        message.role === "system" &&
        message.providerFields?.[provider] === undefined &&
        getParts(message.content).every(
            (part) =>
                part.type === "text" &&
                part.providerFields?.[provider] === undefined,
        )
    );
}

/**
 * The items of one message. `customIds` collects the ids of custom tool calls,
 * whose results have an item type of their own.
 */
function toItems(
    message: PromptMessageType,
    customIds: Set<unknown>,
): NodeType[] {
    if (message.role === "assistant") {
        const items = toAssistantItems(message);
        for (const item of items) {
            if (item["type"] === "custom_tool_call") {
                customIds.add(item["call_id"]);
            }
        }

        return items;
    }

    const content =
        typeof message.content === "string"
            ? message.content
            : message.content.map((part) => toContentPart(part, message.role));
    const base: NodeType =
        message.role === "tool"
            ? {
                  type: customIds.has(message.toolCallId)
                      ? "custom_tool_call_output"
                      : "function_call_output",
                  call_id: requireCallId(
                      "toOpenAiResponsesInput",
                      message.toolCallId,
                  ),
                  output: content,
              }
            : { role: message.role, content };

    return [addProviderFields(base, message, provider)];
}

/**
 * The text of an assistant message, its tool calls and its provider items, in
 * the order of its parts.
 */
function toAssistantItems(message: PromptAssistantMessageType): NodeType[] {
    const items: NodeType[] = [];
    let text = "";
    const endText = (): void => {
        if (text === "") return;
        const base = { role: "assistant", content: text };
        items.push(addProviderFields(base, message, provider));
        text = "";
    };
    for (const part of getParts(message.content)) {
        if (
            part.type === "text" &&
            part.providerFields?.[provider] === undefined
        ) {
            text += part.text;
            continue;
        }

        endText();
        if (part.type === "text") {
            addTextItem(items, part, message);
        } else if (part.type === "toolCall") items.push(toFunctionCall(part));
        else if (part.type === "provider" && part.provider === provider) {
            items.push(part.value);
        } else {
            throw createPartError("toOpenAiResponsesInput", part, "assistant");
        }
    }

    endText();
    const hasFields = message.providerFields?.[provider] !== undefined;
    if (hasFields && !items.some(({ role }) => role === "assistant")) {
        throw new RangeError(
            "toOpenAiResponsesInput: providerFields of an assistant message must be given with text, received a message without text",
        );
    }

    return items;
}

/**
 * Adds a text with fields of its own. `item` among them holds the fields of
 * the message item it came from: texts of one `id` go back into one item.
 */
function addTextItem(
    items: NodeType[],
    part: PromptTextPartType,
    message: PromptAssistantMessageType,
): void {
    const { item, ...fields } = part.providerFields![provider]!;
    const origin = item as NodeType | undefined;
    const id = origin?.["id"];
    let content: string | NodeType[] = part.text;
    if (
        origin === undefined ||
        id !== undefined ||
        Object.keys(fields).length > 0
    ) {
        content = [
            {
                type: "output_text",
                text: part.text,
                ...(id === undefined ? {} : { annotations: [] }),
                ...fields,
            },
        ];
    }

    const previous = items.at(-1);
    if (
        id !== undefined &&
        previous?.["role"] === "assistant" &&
        previous["id"] === id
    ) {
        (previous["content"] as NodeType[]).push(...(content as NodeType[]));
        return;
    }

    const base = { ...origin, role: "assistant", content };
    items.push(addProviderFields(base, message, provider));
}

/** A tool call as an item of its own. */
function toFunctionCall(part: PromptToolCallPartType): NodeType {
    const text = writeArguments(part.arguments);
    const isCustom =
        part.providerFields?.["openai-chat"]?.["type"] === "custom";
    const base = {
        type: isCustom ? "custom_tool_call" : "function_call",
        call_id: requireCallId("toOpenAiResponsesInput", part.id),
        name: part.name,
        [isCustom ? "input" : "arguments"]: text,
    };

    return addProviderFields(base, part, provider);
}

/** A part of the content of a user or system message or of a tool result. */
function toContentPart(part: PromptPartType, role: string): NodeType {
    if (part.type === "provider" && part.provider === provider) {
        return part.value;
    }
    if (part.type === "text") {
        return addProviderFields(
            { type: "input_text", text: part.text },
            part,
            provider,
        );
    }
    if (part.type === "image" && role !== "system") {
        return addProviderFields(
            {
                type: "input_image",
                image_url:
                    part.url ?? `data:${part.mediaType};base64,${part.data}`,
                detail: "auto",
            },
            part,
            provider,
        );
    }

    // `input_audio` takes a `data:` URL or a file id, never a remote URL.
    const isRemoteAudio =
        part.type === "file" &&
        part.url !== undefined &&
        part.mediaType?.startsWith("audio/");
    if (part.type === "file" && role !== "system" && !isRemoteAudio) {
        return addProviderFields(
            part.url === undefined
                ? toFileData(part.mediaType, part.data, part.name)
                : {
                      type: "input_file",
                      file_url: part.url,
                      ...(part.name === undefined
                          ? {}
                          : { filename: part.name }),
                  },
            part,
            provider,
        );
    }

    throw createPartError("toOpenAiResponsesInput", part, role);
}

/** A file or a recording given as Base64. */
function toFileData(
    mediaType: string,
    data: string,
    name = `file.${mediaType.split("/").at(-1)}`,
): NodeType {
    const url = `data:${mediaType};base64,${data}`;

    return mediaType.startsWith("audio/")
        ? { type: "input_audio", audio_url: url }
        : { type: "input_file", filename: name, file_data: url };
}
