import { readLinkAddresses } from "../utils/link-label.util.js";
import { readMarkdownBlocks } from "../utils/markdown-blocks.util.js";
import {
    createOffsetReader,
    joinTextLines,
} from "../utils/markdown-source.util.js";
import { stripInlineMarkdown } from "../utils/strip-inline-markdown.util.js";
import { readTaskBox } from "../utils/markdown-task.util.js";
import type { MarkdownTaskType } from "./extract-markdown-tasks.type.js";

/**
 * Returns the task list items of a Markdown document, such as `- [ ] Test`,
 * in document order.
 *
 * A task is a list item whose first paragraph starts with `[ ]`, `[x]` or
 * `[X]`, on the line of its `-`, `*`, `+` or number, with white space and
 * text after it. Nested items and items in quotes count. A box in code, in an
 * HTML block or in front matter is not a task, and neither is an item with
 * only a box. To tick or clear a task, replace the one character at
 * `markIndex` with `x` or a space. A document without a task returns `[]`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * extractMarkdownTasks("- [x] Write\n- [ ] **Test**")
 * // [
 * //     { text: "Write", isDone: true, depth: 0, markIndex: 3 },
 * //     { text: "Test", isDone: false, depth: 0, markIndex: 15 },
 * // ]
 * extractMarkdownTasks("```\n- [ ] in code\n```") // []
 * @see {@link stripMarkdown} Returns the plain text, without the boxes.
 * @see {@link extractMarkdownLinks} Returns the links and images of Markdown.
 */
export function extractMarkdownTasks(markdown: string): MarkdownTaskType[] {
    const { blocks, definitions, lines } = readMarkdownBlocks(markdown);
    const references = readLinkAddresses(definitions);
    const toOffset = createOffsetReader(markdown, lines);
    const tasks: MarkdownTaskType[] = [];
    for (const block of blocks) {
        if (block.kind !== "paragraph") continue;
        const box = readTaskBox(block.segments, lines);
        if (box === undefined) continue;
        const { row, column } = block.segments[0]!;
        tasks.push({
            text: stripInlineMarkdown(joinTextLines(box.segments), references),
            isDone: box.isDone,
            depth: block.items.length - 1,
            markIndex: toOffset({ row, column: column + 1 }),
        });
    }

    return tasks;
}
