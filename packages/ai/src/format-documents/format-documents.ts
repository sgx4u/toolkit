import {
    escapeAttribute,
    escapeTags,
    isTagName,
} from "../utils/escape.util.js";
import type { PromptDocumentType } from "./format-documents.type.js";

/**
 * Writes sources as numbered document blocks, for a model to read and cite.
 *
 * The first document has `index="1"`, which is the number `parseCitations`
 * reads back. The content is escaped as `wrapUntrustedText` escapes it, and
 * titles, sources and metadata stay inside their quotes. No documents give
 * `""`. This lowers the risk of prompt injection and does not remove it.
 *
 * @throws {@link RangeError} When a metadata key is not an attribute name, or is `index`, `title` or `source`.
 * @example
 * formatDocuments([{ content: "Water boils at 100 C.", title: "Physics" }])
 * // "<documents>\n<document index=\"1\" title=\"Physics\">\nWater boils at 100 C.\n</document>\n</documents>"
 * @see {@link parseCitations} Reads the numbers back from the answer.
 * @see {@link wrapUntrustedText} Wraps one text.
 * @see {@link formatTranscript} Writes a message list as one text.
 */
export function formatDocuments(
    documents: readonly PromptDocumentType[],
): string {
    if (documents.length === 0) return "";

    const blocks = documents.map(
        (document, index) =>
            `<document${writeAttributes(document, index + 1)}>\n${escapeTags(document.content)}\n</document>`,
    );

    return `<documents>\n${blocks.join("\n")}\n</documents>`;
}

/** The attributes of one document tag. */
function writeAttributes(
    { title, source, metadata = {} }: PromptDocumentType,
    index: number,
): string {
    const entries: [string, string | number | boolean | undefined][] = [
        ["index", index],
        ["title", title],
        ["source", source],
    ];
    for (const [key, value] of Object.entries(metadata)) {
        if (!isTagName(key) || ["index", "title", "source"].includes(key)) {
            throw new RangeError(
                `formatDocuments: metadata key must be a free attribute name, received ${JSON.stringify(key)}`,
            );
        }

        entries.push([key, value]);
    }

    return entries
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => ` ${key}="${escapeAttribute(String(value))}"`)
        .join("");
}
