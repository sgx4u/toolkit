/** The content of one fenced block, with the word after its opening fence. */
export type FencedBlockType = {
    language: string;
    content: string;
    /** Where its opening fence and its content start in the text. */
    index: number;
    start: number;
};

/**
 * Returns the fenced blocks of `text`. An opening fence starts a line, or has
 * only its language after it on the line, so backticks inside a JSON string open
 * nothing. A block ends at a fence that starts a line, or at the end of the text.
 */
export function listFencedBlocks(text: string): FencedBlockType[] {
    const blocks: FencedBlockType[] = [];
    // Only `\n` ends a line: JSON text may hold a raw U+2028 inside a string.
    const fence =
        /```(?:(?<=(?<![^\n])[ \t]*```)|(?=[\w+-]*[ \t\r]*(?![^\n])))/g;
    for (let open = fence.exec(text); open; open = fence.exec(text)) {
        const word = /[\w+-]*/y;
        word.lastIndex = fence.lastIndex;
        const language = word.exec(text)![0].toLowerCase();
        const start = word.lastIndex;

        const closing = /\n[ \t]*```/g;
        closing.lastIndex = start;
        const close = closing.exec(text);
        blocks.push({
            language,
            index: open.index,
            start,
            // The line break before the closing fence ends a last number.
            content: text.slice(start, close ? close.index + 1 : text.length),
        });
        fence.lastIndex = close ? closing.lastIndex : text.length;
    }

    return blocks;
}
