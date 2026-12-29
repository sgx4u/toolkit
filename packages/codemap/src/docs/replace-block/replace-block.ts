import { toLf } from "../../utils/line-ending.util.js";
import { maskCode } from "../../utils/mask-code.util.js";
import type { BlockNameType } from "./replace-block.type.js";

/** The first line inside every block. */
const WARNING =
    "> 🤖 Generated from the task files by `codemap tasks`. Do not edit by hand.";

/** Puts new content between the markers of a generated block. */
export function replaceBlock(options: {
    text: string;
    name: BlockNameType;
    content: string;
}): string | undefined {
    const { text, name, content } = options;
    const place = findBlock(text, name);
    if (place === undefined) {
        return undefined;
    }

    const block = wrapBlock(content);
    const current = text.slice(place.start, place.end);
    if (toLf(current) === block) {
        return text;
    }

    const written = usesWindowsEndings(text)
        ? block.replaceAll("\n", "\r\n")
        : block;

    return text.slice(0, place.start) + written + text.slice(place.end);
}

/** Whether the first line break of the page is `\r\n`. */
function usesWindowsEndings(text: string): boolean {
    const first = text.indexOf("\n");

    return first > 0 && text[first - 1] === "\r";
}

/** Finds what is between the markers of a generated block. */
export function findBlock(
    text: string,
    name: BlockNameType,
): { start: number; end: number } | undefined {
    const masked = maskCode(text);
    const begins = [
        ...masked.matchAll(
            // The name ends at a colon or a space; `tasks-extra` is another name.
            new RegExp(`<!-- BEGIN GENERATED ${name}(?=[:\\s])[^>]*-->`, "gu"),
        ),
    ];
    const ends = [
        ...masked.matchAll(new RegExp(`<!-- END GENERATED ${name} -->`, "gu")),
    ];
    const [begin] = begins;
    const [end] = ends;

    return begin === undefined ||
        end === undefined ||
        begins.length > 1 ||
        ends.length > 1 ||
        end.index < begin.index
        ? undefined
        : { start: begin.index + begin[0].length, end: end.index };
}

/**
 * The text between the markers of a block with this content: the line that says
 * not to edit it, then the content.
 */
export function wrapBlock(content: string): string {
    return `\n\n${WARNING}\n\n${content}\n\n`;
}

/** Says what `findBlock` did not find. */
export function describeMissingMarkers(name: BlockNameType): string {
    return `there must be one <!-- BEGIN GENERATED ${name} … --> marker and one <!-- END GENERATED ${name} --> after it`;
}
