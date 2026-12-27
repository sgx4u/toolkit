import { getCheckCharacter, readCodeLength } from "../utils/code.util.js";
import type { ParseReadableCodeArgumentsType } from "./parse-readable-code.type.js";

/** Crockford's Base32 characters in either case. */
const codePattern = /^[0-9A-HJKMNP-TV-Z]+$/i;

/**
 * Reads a code a person typed and gives it in its plain form.
 *
 * Lowercase letters are read as uppercase, `O` as `0`, and `I` and `L` as `1`.
 * Spaces, line breaks, hyphens and dashes are dropped, wherever they are. The
 * result has no hyphens, so compare and store that form. A wrong length, any
 * other character and a wrong check character give `undefined`, before any
 * database query.
 *
 * @throws {RangeError} When `length` is not from 1 (2 with a check character)
 * to 128.
 * @example
 * parseReadableCode(" 7kq4 m9xt ") // "7KQ4M9XT"
 * parseReadableCode("OOOO-IIll") // "00001111"
 * parseReadableCode({ text: "7KQ4-M9X9", hasCheckCharacter: true }) // undefined
 * @see {@link createReadableCode} Creates such a code.
 */
export function parseReadableCode(
    input: string | ParseReadableCodeArgumentsType,
): string | undefined {
    const {
        text,
        hasCheckCharacter = false,
        length = 8,
    }: ParseReadableCodeArgumentsType = typeof input === "string"
        ? { text: input }
        : input;
    const size = readCodeLength({
        functionName: "parseReadableCode",
        hasCheckCharacter,
        length,
    });

    const typed = text
        .replace(/[\s\p{Dash}]/gu, "")
        .replace(/o/gi, "0")
        .replace(/[il]/gi, "1");
    // Checked before the change of case, so that no letter outside ASCII, such
    // as `ſ`, turns into one of the code.
    if (typed.length !== size || !codePattern.test(typed)) return undefined;

    const code = typed.toUpperCase();
    if (
        hasCheckCharacter &&
        getCheckCharacter(code.slice(0, -1)) !== code.slice(-1)
    ) {
        return undefined;
    }

    return code;
}
