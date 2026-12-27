import type { ReadingTimeType } from "../types/reading-time.type.js";
import { readTextArguments } from "../utils/arguments.util.js";
import { readLocale } from "../utils/locale.util.js";
import { countProseWords } from "../utils/prose.util.js";
import type { GetReadingTimeArgumentsType } from "./get-reading-time.type.js";

const defaultWordsPerMinute = 200;

/**
 * Estimates how long text takes to read.
 *
 * The call takes the text itself or one arguments object. `words` is
 * counted as `countWords` counts it. `minutes` is `words / wordsPerMinute`
 * and may be fractional. The default pace is 200 words per minute. A
 * `wordsPerMinute` that is not a finite number greater than 0 uses that
 * default. A malformed locale is ignored. Nothing throws and no input is
 * mutated.
 *
 * @example
 * getReadingTime("one two") // { words: 2, minutes: 0.01 }
 * getReadingTime("") // { words: 0, minutes: 0 }
 * @see {@link countWords} Counts the words this estimate divides.
 */
export function getReadingTime(
    input: string | GetReadingTimeArgumentsType,
): ReadingTimeType {
    const {
        text,
        wordsPerMinute = defaultWordsPerMinute,
        locale,
    } = readTextArguments<GetReadingTimeArgumentsType>(input);
    const words = countProseWords(text, readLocale(locale));
    const pace = readWordsPerMinute(wordsPerMinute);

    return {
        words,
        minutes: words / pace,
    };
}

/** A finite pace greater than 0, or the default. */
function readWordsPerMinute(value: number): number {
    if (!Number.isFinite(value) || value <= 0) return defaultWordsPerMinute;

    return value;
}
