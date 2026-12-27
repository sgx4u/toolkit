import { assertTagNames, createTagScanner } from "../utils/tag-scanner.util.js";
import type {
    ParseTaggedOutputArgumentsType,
    TaggedBlockType,
} from "./parse-tagged-output.type.js";

/**
 * Returns the content of the named `<tag>…</tag>` blocks of a model's reply.
 *
 * Blocks are listed in order, with their content trimmed. An opening tag may
 * have attributes; one of more than 500 characters is not read as a tag. Inside
 * a block only its own closing tag is read, so other tags are part of the
 * content. A block the reply never closes is returned with `isClosed: false`.
 * Names are matched exactly, with case. Tags inside code are read like any
 * other.
 *
 * @throws {@link RangeError} When a name in `tags` is not a tag name.
 * @example
 * parseTaggedOutput({ text: "<answer>42</answer> done", tags: ["answer"] })
 * // [{ tag: "answer", text: "42", isClosed: true }]
 * @see {@link createTaggedOutputStream} Reads tags while a reply streams.
 * @see {@link stripReasoningBlocks} Removes thinking blocks.
 */
export function parseTaggedOutput({
    text,
    tags,
}: ParseTaggedOutputArgumentsType): TaggedBlockType[] {
    assertTagNames("parseTaggedOutput", tags);
    const scanner = createTagScanner(tags);
    const blocks: TaggedBlockType[] = [];
    let open: TaggedBlockType | undefined;
    for (const event of [...scanner.push(text), ...scanner.end()]) {
        if (event.type === "open") {
            open = { tag: event.tag, text: "", isClosed: false };
            blocks.push(open);
        } else if (event.type === "close") {
            open!.isClosed = true;
            open = undefined;
        } else if (event.type === "text" && open) {
            open.text += event.text;
        }
    }
    for (const block of blocks) block.text = block.text.trim();

    return blocks;
}
