import { readTextArguments } from "../utils/arguments.util.js";
import { isInRanges } from "../utils/ranges.util.js";
import {
    leftToRightBidiRanges,
    rightToLeftBidiRanges,
} from "../data/bidi-strong.data.js";
import type {
    GetTextDirectionArgumentsType,
    TextDirectionType,
} from "./get-text-direction.type.js";

const isolateEnd = 0x2069;

/**
 * Returns `"ltr"`, `"rtl"` or `undefined` when the text has no strong
 * character.
 *
 * By default the first strong character decides, as Unicode bidi rule P2
 * and HTML `dir="auto"` do. Isolate runs are skipped. `rule: "majority"`
 * counts strong characters and uses the larger side; a tie uses the first
 * strong character. Strong types are Unicode Bidi_Class L, R and AL.
 * Nothing throws and no input is mutated.
 *
 * The call takes the bare text or one arguments object.
 *
 * @example
 * getTextDirection("Hello") // "ltr"
 * getTextDirection("مرحبا") // "rtl"
 * getTextDirection("123") // undefined
 */
export function getTextDirection(
    input: string | GetTextDirectionArgumentsType,
): TextDirectionType | undefined {
    const { text, rule = "first" } =
        readTextArguments<GetTextDirectionArgumentsType>(input);

    let left = 0;
    let right = 0;
    let first: TextDirectionType | undefined;
    let isolateDepth = 0;
    for (const character of text) {
        const code = character.codePointAt(0)!;
        if (isIsolateStart(code)) {
            isolateDepth += 1;
            continue;
        }
        if (code === isolateEnd) {
            if (isolateDepth > 0) isolateDepth -= 1;
            continue;
        }
        if (isolateDepth > 0) continue;

        const direction = strongDirection(code);
        if (direction === undefined) continue;
        if (rule === "first") return direction;

        first ??= direction;
        if (direction === "ltr") left += 1;
        else right += 1;
    }

    if (left === right) return first;

    return left > right ? "ltr" : "rtl";
}

/** Whether `code` starts a bidi isolate: LRI, RLI or FSI. */
function isIsolateStart(code: number): boolean {
    return code >= 0x2066 && code <= 0x2068;
}

/** `"ltr"` or `"rtl"` for a strong code point. */
function strongDirection(code: number): TextDirectionType | undefined {
    if (isInRanges(code, rightToLeftBidiRanges)) return "rtl";
    if (isInRanges(code, leftToRightBidiRanges)) return "ltr";

    return undefined;
}
