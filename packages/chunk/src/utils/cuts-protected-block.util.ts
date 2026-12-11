import { countLeadingFits } from "./count-leading-fits.util.js";
import {
    isProtectedMarkdownBlock,
    type MarkdownBlockType,
} from "./parse-markdown-blocks.util.js";

/**
 * True when starting an overlap at `boundary` would cut a protected block
 * (a fence, table, or list item, or a fence inside a blockquote) that lies
 * between `boundary` and `contentStart`. A block the overlap covers whole
 * is not cut.
 *
 * `blocks` are in document order.
 */
export function cutsProtectedBlock(
    boundary: number,
    contentStart: number,
    blocks: readonly MarkdownBlockType[],
): boolean {
    // The blocks that overlap `[boundary, contentStart)` are a run that starts
    // at the first block ending after `boundary`, so search for it instead of
    // reading every block for every boundary.
    const low = countLeadingFits(
        blocks.length,
        (index) => (blocks[index] as MarkdownBlockType).end <= boundary,
    );
    for (let index = low; index < blocks.length; index += 1) {
        const block = blocks[index] as MarkdownBlockType;
        if (block.start >= contentStart) break;
        if (isProtectedMarkdownBlock(block)) {
            if (cutsRange(boundary, contentStart, block)) return true;
        } else if (block.kind === "blockquote") {
            for (const fence of block.fences) {
                if (cutsRange(boundary, contentStart, fence)) return true;
            }
        }
    }
    return false;
}

/** True when `[boundary, contentStart)` holds part of `range` but not all. */
function cutsRange(
    boundary: number,
    contentStart: number,
    range: { start: number; end: number },
): boolean {
    const overlaps = range.start < contentStart && range.end > boundary;
    const covers = boundary <= range.start && contentStart >= range.end;
    return overlaps && !covers;
}
