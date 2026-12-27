/**
 * Writes spaces over each comment, so each index stays true. One that is not
 * closed stays, as an error.
 */
export function blankComments(text: string): string {
    return blankOutsideStrings(
        text,
        /"|\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|(?<open>$))/g,
    );
}

/**
 * Writes a space over the comma that follows the last item of an object or
 * array. The text must have its comments blanked.
 */
export function blankTrailingCommas(text: string): string {
    return blankOutsideStrings(text, /"|,(?<=[^\s,[{:]\s*,)(?=\s*[\]}])/g);
}

/**
 * Writes spaces over what `pattern` finds outside the strings, line breaks
 * kept. The pattern also finds the `"` that opens a string, and its group
 * `open` matches where the search must end.
 */
function blankOutsideStrings(text: string, pattern: RegExp): string {
    let result = "";
    let from = 0;
    for (let found = pattern.exec(text); found; found = pattern.exec(text)) {
        if (found[0] === '"') {
            pattern.lastIndex = findStringEnd(text, pattern.lastIndex);
            continue;
        }

        if (found.groups?.["open"] !== undefined) break;

        result += text.slice(from, found.index);
        result += found[0].replaceAll(/[^\r\n]/g, " ");
        from = pattern.lastIndex;
    }

    return result + text.slice(from);
}

/**
 * Returns the index after the quote that closes a string, which is past the end
 * of the text when none does. It reads the string in pieces, because one match
 * over millions of escapes overflows the stack.
 */
function findStringEnd(text: string, start: number): number {
    const piece = /[^"\\]*(?:\\[\s\S][^"\\]*){0,1000}/y;
    let end = start;
    let from: number;
    do {
        from = end;
        piece.lastIndex = from;
        piece.test(text);
        end = piece.lastIndex;
    } while (end > from);

    return end + 1;
}
