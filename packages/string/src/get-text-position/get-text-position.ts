import { toCount } from "../utils/count.util.js";
import { countUnits } from "../utils/units.util.js";
import type {
    GetTextPositionArgumentsType,
    TextPositionType,
} from "./get-text-position.type.js";

/**
 * Finds the line and the column of an index, both counted from 1, as an editor
 * and an error message show them.
 *
 * `index` is a code-unit index, which is what `indexOf`, the `index` of a
 * regular expression match and most parsers give. The column counts graphemes,
 * so an accent or an emoji before the place does not move it; ask for
 * `"codeUnit"` for a tool that counts as the language server protocol does.
 * `\n`, `\r\n` and `\r` end a line, and the index of a line break is on the
 * line that it ends; counted in graphemes, both halves of `\r\n` have the same
 * column. An index inside any other grapheme has the column after it. An index is
 * clamped to the text, so the length of the text is the
 * place after its last character. Nothing throws and no input is mutated.
 *
 * @example
 * getTextPosition({ text: "a: 1\nb = 2", index: 7 }) // { line: 2, column: 3 }
 * getTextPosition({ text: "a: 1", index: 0 }) // { line: 1, column: 1 }
 * @see {@link splitLines} Splits text on the same line breaks.
 */
export function getTextPosition({
    text,
    index,
    unit = "grapheme",
}: GetTextPositionArgumentsType): TextPositionType {
    const end = toCount(index, text.length);
    let line = 1;
    let lineStart = 0;
    for (const lineBreak of text.matchAll(/\r\n|\n|\r/g)) {
        const next = lineBreak.index + lineBreak[0].length;
        if (next > end) break;

        line += 1;
        lineStart = next;
    }

    // `\r\n` is one grapheme, so an index at its `\n` is at its start.
    const isInsideBreak =
        unit === "grapheme" &&
        text.charAt(end - 1) === "\r" &&
        text.charAt(end) === "\n";
    const before = text.slice(lineStart, isInsideBreak ? end - 1 : end);

    return { line, column: countUnits(before, unit) + 1 };
}
