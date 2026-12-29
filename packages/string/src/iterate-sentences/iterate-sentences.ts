import { readLocale } from "../utils/locale.util.js";
import {
    splitSentenceSegments,
    splitSentenceTexts,
} from "../utils/prose.util.js";
import type { IterateSentencesArgumentsType } from "./iterate-sentences.type.js";

// A sentence can only end in text that holds one of these.
const terminatorExpression = /[\p{Sentence_Terminal}\n\r\u0085\u2028\u2029]/u;
// A closing quote of one language opens in another, so both kinds count.
const periodEndExpression = /\.[\s"'\p{Pi}\p{Pf}\p{Pe}]*$/u;

/**
 * Gives whole sentences as text arrives in chunks, such as the answer of a
 * model that is read aloud or shown as captions.
 *
 * The call takes the chunks or one arguments object. The sentences are split as
 * `splitSentences` splits them, and trimmed; the two can differ where only
 * later text tells, as with a run of `…`. A sentence is given when the text
 * after it shows that it has ended: after a period, that is the next sentence
 * up to the end of its first word with a letter, so `3.` of `3.5` or `Dr.` is
 * not given too early. The rest is given when the chunks end. Only the text not
 * yet given is held. An error of `chunks` is passed on, and leaving the loop
 * early closes `chunks`.
 *
 * @throws The error of `chunks`, when reading them fails.
 *
 * @example
 * for await (const sentence of iterateSentences(["Hi. How ", "are you?"])) console.log(sentence) // "Hi.", then "How are you?"
 * @see {@link splitSentences} Splits text that you already hold.
 * @see {@link iterateLines} Gives the lines of the same kind of chunks.
 */
export async function* iterateSentences(
    input:
        | AsyncIterable<string>
        | Iterable<string>
        | IterateSentencesArgumentsType,
): AsyncGenerator<string, void, undefined> {
    const { chunks, locale } =
        typeof input === "object" && "chunks" in input
            ? input
            : { chunks: input, locale: undefined };
    const tags = readLocale(locale);
    let pending = "";
    let readLength = 0;
    let mayEnd = false;
    for await (const chunk of chunks) {
        pending += chunk;
        mayEnd ||= terminatorExpression.test(chunk);
        // Waiting a little on a very long sentence keeps the time linear.
        if (!mayEnd || pending.length < readLength + (readLength >> 6)) {
            continue;
        }

        const segments = splitSentenceSegments(pending, tags);
        const count = countEnded(segments);
        for (const segment of segments.slice(0, count)) {
            const sentence = segment.trim();
            if (sentence.length > 0) yield sentence;
        }

        pending = segments.slice(count).join("");
        mayEnd = terminatorExpression.test(pending);
        readLength = pending.length;
    }

    yield* splitSentenceTexts(pending, tags);
}

/** How many of the leading segments no later chunk can change. */
function countEnded(segments: readonly string[]): number {
    let count = 0;
    while (count < segments.length - 1) {
        const current = segments[count] as string;
        const next = (segments[count + 1] as string).trimStart();
        // Numbers after a period may still turn out to go on the sentence.
        const letter = next.search(/\p{L}/u);
        const isSettled =
            next.length > 0 &&
            (count + 2 < segments.length ||
                !periodEndExpression.test(current.slice(-8)) ||
                (letter !== -1 && /\s/u.test(next.slice(letter))));
        if (!isSettled) break;
        count += 1;
    }

    return count;
}
