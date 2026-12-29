import { decodeBase64 } from "@sgx4u/string";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import type { MessageTokenOptionsType } from "../count-message-tokens/count-message-tokens.type.js";
import type {
    PromptFilePartType,
    PromptImagePartType,
    PromptMessageType,
    PromptReasoningPartType,
    PromptTextPartType,
    PromptToolCallPartType,
} from "../types/prompt-message.type.js";
import { assertNonNegativeInteger } from "./assert.util.js";
import { getParts } from "./message.util.js";
import { isNode } from "./node.util.js";
import type { NodeType } from "./node.util.js";
import { readDataUrl } from "./read.util.js";

/** The tokens a message costs beside its content, when not given. */
export const defaultOverheadTokens = 4;

/** Throws for an overhead that is not a non-negative integer. */
export function assertOverhead(
    functionName: string,
    value: number | undefined,
): void {
    if (value === undefined) return;
    assertNonNegativeInteger({
        functionName,
        name: "messageOverheadTokens",
        value,
    });
}

/** The provider types that are an image or a file, and which of the two. */
const mediaKinds: Readonly<Record<string, "image" | "file">> = {
    image: "image",
    image_url: "image",
    input_image: "image",
    computer_screenshot: "image",
    image_generation_call: "image",
    document: "file",
    file: "file",
    input_file: "file",
    input_audio: "file",
    container_upload: "file",
};

/** The fields that hold the Base64 of media. */
const dataKeys = ["data", "file_data", "result"];

/** The fields that hold the URL or the id of media. */
const addressKeys = ["url", "image_url", "file_url", "audio_url", "file_id"];

/** The tokens of one message. */
export function countOneMessage(
    message: PromptMessageType,
    {
        countTokens = estimateTokenCount,
        countMediaTokens = () => 1600,
        messageOverheadTokens = defaultOverheadTokens,
    }: MessageTokenOptionsType,
): number {
    let total = messageOverheadTokens;
    // A Chat Completions reply names its audio beside the content.
    const audio = message.providerFields?.["openai-chat"]?.["audio"];
    if (isNode(audio) && typeof audio["id"] === "string") {
        total += countMediaTokens({ type: "file", url: audio["id"] });
    }

    for (const part of getParts(message.content)) {
        if (part.type === "image" || part.type === "file") {
            const document = readPlainText(part);
            total +=
                document === undefined
                    ? countMediaTokens(part)
                    : countTokens(document);
        } else if (part.type === "provider") {
            // Media at any depth counts as media, and the rest as JSON text.
            const text = JSON.stringify(part.value, (key, node: unknown) => {
                const media = isNode(node) ? readMedia(node) : undefined;
                if (media === undefined) return node;
                total += countMediaTokens(media);

                return undefined;
            }) as string | undefined;
            if (text !== undefined) total += countTokens(text);
        } else {
            total += countTokens(readPartText(part));
        }
    }

    return total;
}

/** The text of a plain text document given as Base64. */
function readPlainText(
    part: PromptImagePartType | PromptFilePartType,
): string | undefined {
    return part.data !== undefined && part.mediaType === "text/plain"
        ? decodeBase64(part.data)
        : undefined;
}

/** The image or file a node of a provider is, when it is one. */
function readMedia(
    node: NodeType,
): PromptImagePartType | PromptFilePartType | undefined {
    const name = String(node["type"]);
    if (!Object.hasOwn(mediaKinds, name)) return undefined;
    const type = mediaKinds[name]!;
    // Anthropic and Chat Completions nest the content one level down.
    const holder =
        [
            node["source"],
            node["file"],
            node["image_url"],
            node["input_audio"],
        ].find(isNode) ?? node;
    // A plain text document is text.
    if (holder["type"] === "text") return undefined;
    for (const key of [...dataKeys, ...addressKeys]) {
        const value = holder[key];
        if (typeof value !== "string") continue;
        const data = readDataUrl(value);
        if (data) return { type, ...data };
        if (addressKeys.includes(key)) return { type, url: value };
        const fallback =
            type === "image" ? "image/png" : "application/octet-stream";

        return {
            type,
            data: value,
            mediaType: String(holder["media_type"] ?? fallback),
        };
    }

    return undefined;
}

/** The text a part is counted by. */
function readPartText(
    part: PromptTextPartType | PromptReasoningPartType | PromptToolCallPartType,
): string {
    if (part.type !== "toolCall") return part.text;
    const text =
        typeof part.arguments === "string"
            ? part.arguments
            : (JSON.stringify(part.arguments) ?? "");

    return `${part.name}\n${text}`;
}
