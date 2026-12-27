import { restoreText } from "../restore-text/restore-text.js";
import type { CreateRestorationStreamArgumentsType } from "./create-restoration-stream.type.js";

// The longest placeholder that is found when split across chunks.
const longestPlaceholder = 100;

/**
 * Creates a `TransformStream` that puts values back in streamed text, such as
 * a model's reply, also where a placeholder is split across chunks.
 *
 * Only an unclosed `[` near the end is held back, for at most 100
 * characters, so a longer placeholder split across chunks stays. The rest is
 * written at once. Nothing throws and no input is mutated.
 *
 * @example
 * createRestorationStream({ vault: { "[EMAIL_1]": "a@b.co" } })
 * // "Hi [EMA" then "IL_1]!" written to it reads "Hi a@b.co!"
 * @see {@link restoreText} Restores a whole text.
 * @see {@link createRedactionStream} Writes the placeholders in a stream.
 */
export function createRestorationStream({
    vault,
}: CreateRestorationStreamArgumentsType): TransformStream<string, string> {
    let pending = "";

    return new TransformStream<string, string>({
        transform: (chunk, controller) => {
            pending += chunk;
            const open = pending.lastIndexOf("[");
            const isPartial =
                open !== -1 &&
                pending.length - open < longestPlaceholder &&
                !pending.includes("]", open);
            const cut = isPartial ? open : pending.length;
            if (cut === 0) return;
            controller.enqueue(
                restoreText({ text: pending.slice(0, cut), vault }),
            );
            pending = pending.slice(cut);
        },
        flush: (controller) => {
            if (pending !== "") controller.enqueue(pending);
        },
    });
}
