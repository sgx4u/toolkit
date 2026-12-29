import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { assertNonNegativeInteger } from "../utils/assert.util.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import { findLastFit } from "../utils/last-fit.util.js";
import {
    createStartCheck,
    readMessageText,
} from "../utils/provider-messages.util.js";
import type {
    ChunkMessagesArgumentsType,
    MessageChunkType,
} from "./chunk-messages.type.js";

/**
 * Splits a chat history into consecutive chunks of at most `maxTokens`
 * tokens, cut between messages.
 *
 * A history that fits is one chunk, and an empty history gives `[]`. A message
 * that `canStartRun` rejects stays with the message before it. By default it
 * rejects a tool result, so a result is never separated from the call it
 * answers: a message with the `role` `"tool"` or `"function"`, a message that
 * holds a `tool_result` or `toolResult` block or a `functionResponse` part, or
 * an item whose `type` ends in `_output`, such as `function_call_output`, or an
 * `mcp_approval_response`. It keeps calls made together in one chunk too, and a
 * `reasoning` item with the item after it and with a call that only assistant
 * messages separate from it, and every message from a call to an item that
 * answers it, found by the id they share: a `call_id`, or an `id` that the
 * answer names as `tool_use_id`, `tool_call_id`, `toolCallId`, `toolUseId`,
 * `approval_request_id` or the `id` of a `functionResponse`. By default a
 * message counts as its string `content`, with its `tool_calls` and
 * `function_call`, and any other message or item as its whole JSON.
 * `overlapMessages` repeats that many messages at the start of the next chunk,
 * fewer when they would not fit or when repeating them would split a call from
 * its results. Each chunk holds the same message objects, in order, with
 * `start` and `end` as indexes into the input (`end` exclusive) and
 * `tokenCount` counted as `truncateMessagesToTokens` counts a history. A
 * message, or a call with its results, that does not fit alone throws
 * `RangeError`, because half of a message is not a message the caller passed;
 * shorten it first. The input is not changed.
 *
 * @returns The chunks, in the order of the history.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `overlapMessages` is not a non-negative integer.
 * @throws {@link RangeError} When `overheadTokens` is not a non-negative integer.
 * @throws {@link RangeError} When a message, or a call with the results kept with it, counts more than `maxTokens`.
 * @example
 * const countTokens = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
 * const messages = [
 *     { role: "user", content: "One two three" },
 *     { role: "assistant", content: "Four five" },
 *     { role: "user", content: "Six seven eight" },
 * ];
 * chunkMessages({ messages, maxTokens: 5, countTokens, separator: " " }).map((chunk) => chunk.messages.map((message) => message.content))
 * // [["One two three", "Four five"], ["Six seven eight"]]
 * @see {@link truncateMessagesToTokens} Fits a chat history to one token limit.
 * @see {@link chunkBySimilarity} Splits embedded segments where neighbours diverge.
 * @see {@link chunkText} Splits a plain text into chunks.
 * @see {@link batchByTokens} Groups items into batches that fit a token limit.
 */
export function chunkMessages<MessageType extends object>({
    messages,
    maxTokens,
    countTokens = estimateTokenCount,
    overlapMessages = 0,
    toText = readMessageText,
    overheadTokens = 0,
    separator = "\n",
    canStartRun = createStartCheck(messages),
}: ChunkMessagesArgumentsType<MessageType>): MessageChunkType<MessageType>[] {
    assertMaxTokens("chunkMessages", maxTokens);
    assertNonNegativeInteger({
        functionName: "chunkMessages",
        name: "overlapMessages",
        value: overlapMessages,
    });
    assertNonNegativeInteger({
        functionName: "chunkMessages",
        name: "overheadTokens",
        value: overheadTokens,
    });
    if (messages.length === 0) return [];

    const texts = messages.map((message) => toText(message));
    // Every index a chunk may start at, and the end of the history. A unit is
    // the messages between two of them.
    const cuts = messages.flatMap((message, index) =>
        index === 0 || canStartRun(message, index, messages) ? [index] : [],
    );
    cuts.push(messages.length);
    const unitCount = cuts.length - 1;
    const countUnits = (first: number, last: number): number => {
        const kept = texts.slice(cuts[first], cuts[last]);

        return countTokens(kept.join(separator)) + overheadTokens * kept.length;
    };

    const chunks: MessageChunkType<MessageType>[] = [];
    let first = 0;
    let last = 0;
    while (last < unitCount) {
        // The next chunk holds at least one new unit, so the repeated ones
        // are given up first.
        while (first < last && countUnits(first, last + 1) > maxTokens) {
            first += 1;
        }

        const next = findLastFit(
            last,
            unitCount,
            (candidate) => countUnits(first, candidate) <= maxTokens,
        );
        if (next === last) {
            throw new RangeError(
                `chunkMessages: maxTokens must be at least the token count of a message with the messages kept with it, received ${maxTokens}`,
            );
        }

        const start = cuts[first]!;
        const end = cuts[next]!;
        chunks.push({
            messages: messages.slice(start, end),
            start,
            end,
            tokenCount: countUnits(first, next),
        });
        last = next;
        const earliest = Math.max(start, end - overlapMessages);
        first = last;
        while (first > 0 && cuts[first - 1]! >= earliest) first -= 1;
    }

    return chunks;
}
