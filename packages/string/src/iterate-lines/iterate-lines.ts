/**
 * Gives the lines of text that arrives in chunks, one at a time.
 *
 * A line ends at `\n`, `\r\n` or `\r`, also when `\r` and `\n` come in two
 * chunks. The break is not part of the line. A break at the very end makes
 * no empty last line, unlike `splitLines`. A line is given as soon as its
 * break arrives, and only the unfinished line is held. No chunks, or empty
 * ones, give no line. An error of `chunks` is passed on, and leaving the
 * loop early closes `chunks`.
 *
 * @throws The error of `chunks`, when reading them fails.
 *
 * @example
 * for await (const line of iterateLines(["a\r", "\nb", "c"])) console.log(line) // "a", then "bc"
 * @see {@link splitLines} Splits text that you already hold.
 * @see {@link iterateSentences} Gives the sentences of the same kind of chunks.
 */
export async function* iterateLines(
    chunks: AsyncIterable<string> | Iterable<string>,
): AsyncGenerator<string, void, undefined> {
    let pending = "";
    let followsCarriageReturn = false;
    for await (const chunk of chunks) {
        if (chunk.length === 0) continue;

        const text =
            followsCarriageReturn && chunk.startsWith("\n")
                ? chunk.slice(1)
                : chunk;
        followsCarriageReturn = chunk.endsWith("\r");
        const lines = text.split(/\r\n|\r|\n/u);
        lines[0] = pending + (lines[0] as string);
        pending = lines.pop() as string;
        yield* lines;
    }

    if (pending.length > 0) yield pending;
}
