import type { MarkdownLinkType } from "../extract-markdown-links/extract-markdown-links.type.js";
import { createExpansionBudget } from "./expansion-budget.util.js";
import { findInlineLinks } from "./inline-links.util.js";
import { decodeMarkdown, findLastCodeFences } from "./inline-tokens.util.js";
import { normalizeLinkLabel } from "./link-label.util.js";
import type { LinkTargetType } from "./link-target.util.js";
import { readMarkdownBlocks } from "./markdown-blocks.util.js";
import type {
    MarkdownBlocksType,
    MarkdownBlockType,
    MarkdownSegmentType,
} from "./markdown-blocks.util.js";
import {
    createOffsetReader,
    findLineOffsets,
    findPosition,
} from "./markdown-source.util.js";
import type { PositionType } from "./markdown-source.util.js";

/** Links and images found inside one link or image, at most. */
const maximumLinkNesting = 32;

/** Where an address is written in the document, and how. */
export type MarkdownLinkPlaceType = {
    isAutolink: boolean;
    /**
     * Offset of the address, with its `<` when it has one. That of a reference
     * link is in its definition.
     */
    start: number;
    /** Offset after the address. */
    end: number;
    /** Whether it is an autolink in the text of another link. */
    isInLink: boolean;
};

/** One link and where its address is written. */
export type LocatedMarkdownLinkType = {
    link: MarkdownLinkType;
    place: MarkdownLinkPlaceType;
};

/** What a link definition gives a reference link. */
type DefinitionType = {
    url: string;
    title: string | undefined;
    start: PositionType;
    end: PositionType;
};

/**
 * The links and images of a document in document order, each with the place
 * of its address as offsets into `markdown`.
 *
 * @example
 * locateMarkdownLinks("[a](b)")[0]?.place
 * // { isAutolink: false, start: 4, end: 5, isInLink: false }
 */
export function locateMarkdownLinks(
    markdown: string,
): LocatedMarkdownLinkType[] {
    const { blocks, definitions, lines } = readMarkdownBlocks(markdown);
    const offsetOf = createOffsetReader(markdown, lines);
    const references = readReferences(definitions);
    const budget = createExpansionBudget(markdown.length);
    /** The definitions that a link in `result` uses. */
    const used = new Set<DefinitionType>();
    const result: LocatedMarkdownLinkType[] = [];
    for (const segments of blocks.flatMap(listTexts)) {
        const text = segments.map((segment) => segment.text).join("\n");
        const lineOffsets = findLineOffsets(text);
        const toOffset = (index: number): number =>
            offsetOf(findPosition(lineOffsets, segments, index));
        const { links, autolinks } = findInlineLinks(
            text,
            references,
            findLastCodeFences(text),
        );
        const found = [
            ...links.filter(({ depth }) => depth < maximumLinkNesting),
            ...autolinks,
        ].sort((first, second) => first.start - second.start);
        /** Where the last link that is no image ends. */
        let linkEnd = 0;
        for (const item of found) {
            if (!("target" in item)) {
                const { start, next, url, text: shown } = item;
                result.push({
                    link: { kind: "link", text: shown, url, title: undefined },
                    place: {
                        isAutolink: true,
                        start: toOffset(start),
                        end: toOffset(next),
                        isInLink: start < linkEnd,
                    },
                });
                continue;
            }

            const { isImage, textStart, close, next, target } = item;
            if (!isImage) linkEnd = next;
            const isInline = "address" in target;
            const { url, title } = isInline
                ? decodeTarget(target)
                : target.definition;
            if (!isInline) {
                const size = url.length + (title?.length ?? 0);
                if (used.has(target.definition) && !budget.take(size)) continue;
                used.add(target.definition);
            }

            result.push({
                link: {
                    kind: isImage ? "image" : "link",
                    text: decodeLinkText(text.slice(textStart, close)),
                    url,
                    title,
                },
                place: {
                    isAutolink: false,
                    start: isInline
                        ? toOffset(target.start)
                        : offsetOf(target.definition.start),
                    end: isInline
                        ? toOffset(target.end)
                        : offsetOf(target.definition.end),
                    isInLink: false,
                },
            });
        }
    }

    return result;
}

/** The definitions by label, the first of each, decoded. */
function readReferences(
    definitions: MarkdownBlocksType["definitions"],
): Map<string, DefinitionType> {
    const references = new Map<string, DefinitionType>();
    for (const { label, url, title, start, end } of definitions) {
        const key = normalizeLinkLabel(label);
        if (references.has(key)) continue;
        references.set(key, {
            ...decodeTarget({ address: url, title }),
            start,
            end,
        });
    }

    return references;
}

/** The parts of a block whose inline Markdown is read on its own. */
function listTexts(
    block: MarkdownBlockType,
): (readonly MarkdownSegmentType[])[] {
    if (block.kind === "paragraph" || block.kind === "heading") {
        return [block.segments];
    }
    if (block.kind !== "table") return [];

    return [block.header, ...block.rows].flat().map((cell) => [cell]);
}

/** An address and a title with their escapes and references decoded. */
function decodeTarget({
    address,
    title,
}: Pick<LinkTargetType, "address" | "title">): {
    url: string;
    title: string | undefined;
} {
    return {
        url: decodeMarkdown(address).replaceAll(" ", "%20"),
        title: title === undefined ? undefined : decodeMarkdown(title),
    };
}

/** Decodes link text, in which a hard break is written as its line break. */
function decodeLinkText(text: string): string {
    return decodeMarkdown(text.replace(/\\\n|(?<! ) {2,}\n/g, "\n"));
}
