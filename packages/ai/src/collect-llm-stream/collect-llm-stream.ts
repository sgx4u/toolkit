import type { LlmResponseType } from "../read-llm-response/read-llm-response.type.js";
import {
    discardedParts,
    readLlmStream,
} from "../read-llm-stream/read-llm-stream.js";
import type {
    LlmStreamPartType,
    ReadLlmStreamArgumentsType,
} from "../read-llm-stream/read-llm-stream.type.js";

/**
 * Reads a whole streamed reply of OpenAI, Anthropic or Gemini into the same
 * shape as a reply that is not streamed.
 *
 * The result has the fields {@link readLlmResponse} gives. `turn` is built
 * from the pieces, as {@link readLlmStream} tells, so it can differ from the
 * one of a reply sent whole: Gemini text stays split as it came. The
 * reasoning of two Gemini thought parts in one chunk is joined with no blank
 * line between them.
 *
 * It reads as {@link readLlmStream} does. A stream that reports an error or is
 * cut off rejects, so a part of a reply is never taken for the whole one. The
 * text, reasoning, sources and tool call of an Anthropic block closed with
 * `incomplete: true` are left out, and `citations` count the text that stays.
 *
 * @throws {RangeError} As a rejection, when `maximumEventSize` is not above 0 or one event is longer than it.
 * @throws As a rejection, what {@link readLlmStream} rejects with.
 * @example
 * await collectLlmStream({
 *     provider: "gemini",
 *     source: [
 *         'data: {"candidates":[{"content":{"parts":[{"text":"Hi"}]},"finishReason":"STOP"}]}\n\n',
 *     ],
 * })
 * // { text: "Hi", reasoning: "", sources: [], citations: [], toolCalls: [], finishReason: "stop", usage: undefined, turn: [{ text: "Hi" }] }
 * @example
 * const reply = await collectLlmStream({ provider: "anthropic", source: response });
 * if (reply.finishReason === "toolCalls") {
 *     // The next request holds the turn as it is, then one result for each call.
 *     messages.push({ role: "assistant", content: reply.turn });
 *     messages.push({ role: "user", content: results });
 * }
 * @see {@link readLlmStream} Gives the parts as they arrive.
 * @see {@link readLlmResponse} Reads a reply that is not streamed.
 */
export async function collectLlmStream(
    stream: ReadLlmStreamArgumentsType,
): Promise<LlmResponseType> {
    const given: LlmStreamPartType[] = [];
    const reply: LlmResponseType = {
        text: "",
        reasoning: "",
        sources: [],
        citations: [],
        toolCalls: [],
        finishReason: "other",
        usage: undefined,
        turn: undefined,
    };

    for await (const part of readLlmStream(stream)) {
        if (part.type === "toolCall") reply.toolCalls.push(part.toolCall);
        else if (part.type === "usage") reply.usage = part.usage;
        else if (part.type === "finish") {
            reply.finishReason = part.finishReason;
            reply.turn = part.turn;
        } else given.push(part);
    }

    addKept(given, reply);

    return reply;
}

/**
 * Adds the text, reasoning, sources and citations of the parts whose block the
 * API did not give up on. Citations are moved past the text left out.
 */
function addKept(parts: LlmStreamPartType[], reply: LlmResponseType): void {
    const texts: string[] = [];
    const reasonings: string[] = [];
    /** The place in `reply.sources` of each source part, kept or not. */
    const sourceIndexes: (number | undefined)[] = [];
    let removedLength = 0;
    for (const part of parts) {
        const isDiscarded = discardedParts.has(part);
        if (part.type === "text") {
            if (isDiscarded) removedLength += part.text.length;
            else texts.push(part.text);
        } else if (part.type === "reasoning") {
            if (!isDiscarded) reasonings.push(part.text);
        } else if (part.type === "source") {
            sourceIndexes.push(
                isDiscarded ? undefined : reply.sources.push(part.source) - 1,
            );
        } else if (part.type === "citation") {
            // No citation is given for a discarded block.
            reply.citations.push({
                sourceIndex: sourceIndexes[part.sourceIndex]!,
                start: part.start - removedLength,
                end: part.end - removedLength,
            });
        }
    }

    reply.text = texts.join("");
    reply.reasoning = reasonings.join("");
}
