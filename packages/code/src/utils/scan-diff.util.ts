import type { CodeTokenKindType } from "../tokenize-code/tokenize-code.type.js";
import { indexOrEnd, pushSpan } from "./code-cursor.util.js";
import type { CodeCursorType } from "./code-cursor.util.js";

/** Scans a unified diff, one line at a time. */
export function scanDiff(cursor: CodeCursorType): void {
    const { code } = cursor;
    let isAfterOldFile = false;
    while (cursor.index < code.length) {
        const { index } = cursor;
        const end = indexOrEnd(code, "\n", index) + 1;
        // Only a pair of lines names the files: `--- a` alone is a removed line.
        const isOldFile =
            code.startsWith("--- ", index) && code.startsWith("+++ ", end);
        const isFile =
            isOldFile || (isAfterOldFile && code.startsWith("+++ ", index));
        pushSpan(
            cursor,
            isFile ? "meta" : getLineType(code.charAt(index)),
            end,
        );
        isAfterOldFile = isOldFile;
    }
}

/** The type of a line of a diff, from its first character. */
function getLineType(mark: string): CodeTokenKindType {
    if (mark === "+") return "inserted";
    if (mark === "-") return "deleted";

    return /[ \r\n]/.test(mark) ? "plain" : "meta";
}
