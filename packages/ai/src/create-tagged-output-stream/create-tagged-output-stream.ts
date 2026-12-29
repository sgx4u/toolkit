import { assertTagNames, createTagScanner } from "../utils/tag-scanner.util.js";
import type { TagEventType } from "../utils/tag-scanner.util.js";
import type {
    CreateTaggedOutputStreamArgumentsType,
    TaggedOutputPartType,
} from "./create-tagged-output-stream.type.js";

/**
 * Creates a `TransformStream` that splits a streamed reply into text inside
 * and outside named tags, such as to hide a `<think>` block while it arrives.
 *
 * The tags themselves are not written. A tag cut between two chunks is held
 * until it is known, so no part of it shows as text. A `<` that starts no
 * named tag passes through, and an unclosed last block still gives its text.
 * Text is not trimmed. Tags are read as `parseTaggedOutput` reads them.
 *
 * @throws {@link RangeError} When a name in `tags` is not a tag name.
 * @example
 * const stream = createTaggedOutputStream({ tags: ["think"] });
 * // "<th", "ink>a</think>b" gives
 * // { tag: "think", text: "a" }, { tag: undefined, text: "b" }
 * @see {@link parseTaggedOutput} Reads a whole reply.
 */
export function createTaggedOutputStream({
    tags,
}: CreateTaggedOutputStreamArgumentsType): TransformStream<
    string,
    TaggedOutputPartType
> {
    assertTagNames("createTaggedOutputStream", tags);
    const scanner = createTagScanner(tags);
    const write = (
        events: TagEventType[],
        controller: TransformStreamDefaultController<TaggedOutputPartType>,
    ): void => {
        for (const event of events) {
            if (event.type === "text") {
                controller.enqueue({ tag: event.tag, text: event.text });
            }
        }
    };

    return new TransformStream({
        transform: (chunk, controller) => {
            write(scanner.push(chunk), controller);
        },
        flush: (controller) => {
            write(scanner.end(), controller);
        },
    });
}
