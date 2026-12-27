import { maximumGeneratedLength } from "../constants/limits.constant.js";
import { safeString } from "../utils/text-value.util.js";
import { countUnits, splitIntoUnits } from "../utils/units.util.js";
import type { FormatSprintfArgumentsType } from "./format-sprintf.type.js";

// `1$`, then flags, a width and a precision, then the letter.
// A width starts with no `0`, so a run of zeros is read in one way only.
const specifierExpression =
    /(?:([1-9]\d*)\$)?([-+ 0]*)((?:[1-9]\d*)?)(?:\.(\d*))?([sdifj])/y;

/** The largest precision that `toFixed` takes. */
const maximumPrecision = 100;

/** One value specifier read from a template. */
type ParsedSpecifierType = {
    specifier: string;
    argumentIndex: number | undefined;
    flags: string;
    width: number;
    precision: number | undefined;
    end: number;
};

/**
 * Formats a template with `printf` specifiers.
 *
 * `%%` writes `%`. `%s` uses `String`. `%d` and `%i` write an integer truncated
 * toward zero, and a `bigint` in full. `%f` writes `Number`. `%j` writes JSON,
 * or the word `undefined` when that cannot be encoded. `%1$s` selects the first
 * argument. Numbered specifiers do not move the cursor used by unnumbered ones.
 * A width pads on the left, as in `%5s`. The flags are `-` to pad on the right,
 * `0` to pad a number with zeros, `+` to sign a positive number and a space to
 * put a space there. A precision sets the decimals of `%f`, from 0 to 100, and
 * the longest text of `%s`. Width and precision count graphemes. The padding of
 * one call is at most 1,000,000 characters. A template with a stray `%`, an
 * unknown specifier, a precision on another specifier, or a specifier without
 * its argument gives `undefined`. Nothing throws and the `values` array is not
 * mutated.
 *
 * @example
 * formatSprintf({ template: "Hi %s", values: ["Ada"] }) // "Hi Ada"
 * formatSprintf({ template: "%d %f %%", values: [1.9, 1.5] }) // "1 1.5 %"
 * formatSprintf({ template: "%.2f %05d", values: [3.14159, 42] }) // "3.14 00042"
 * formatSprintf({ template: "[%-4s][%+d]", values: ["ab", 5] }) // "[ab  ][+5]"
 * formatSprintf({ template: "%1$s %1$s", values: ["A"] }) // "A A"
 * formatSprintf({ template: "%j", values: [{ a: 1 }] }) // '{"a":1}'
 * formatSprintf({ template: "%s", values: [] }) // undefined
 * @see {@link interpolate} Fills `{name}` placeholders from an object.
 */
export function formatSprintf({
    template,
    values,
}: FormatSprintfArgumentsType): string | undefined {
    let result = "";
    let index = 0;
    let nextArgument = 0;
    let paddingLeft = maximumGeneratedLength;
    while (index < template.length) {
        if (template.charAt(index) !== "%") {
            result += template.charAt(index);
            index += 1;
            continue;
        }

        if (template.charAt(index + 1) === "%") {
            result += "%";
            index += 2;
            continue;
        }

        const parsed = readSpecifier(template, index);
        if (parsed === undefined) return undefined;

        const argumentIndex = parsed.argumentIndex ?? nextArgument;
        if (parsed.argumentIndex === undefined) {
            nextArgument += 1;
        }

        if (argumentIndex >= values.length) return undefined;

        const written = formatArgument(parsed, values[argumentIndex]);
        const field = padField({ written, parsed, limit: paddingLeft });
        paddingLeft -= field.length - written.length;
        result += field;
        index = parsed.end;
    }

    return result;
}

/**
 * The specifier that starts at `start`, or `undefined` when the text is not
 * one.
 */
function readSpecifier(
    template: string,
    start: number,
): ParsedSpecifierType | undefined {
    const expression = new RegExp(specifierExpression);
    expression.lastIndex = start + 1;
    const match = expression.exec(template);
    if (match === null) return undefined;

    const [, number, flags = "", width = "", decimals, specifier = ""] = match;
    const precision = decimals === undefined ? undefined : Number(decimals);
    if (precision !== undefined) {
        if (specifier !== "s" && specifier !== "f") return undefined;
        if (specifier === "f" && precision > maximumPrecision) return undefined;
    }

    return {
        specifier,
        argumentIndex: number === undefined ? undefined : Number(number) - 1,
        flags,
        width: Number(width),
        precision,
        end: expression.lastIndex,
    };
}

/** The text for one specifier, before its width. */
function formatArgument(
    { specifier, flags, precision }: ParsedSpecifierType,
    argument: unknown,
): string {
    if (specifier === "j") return safeJson(argument);
    if (specifier === "s") {
        const text = safeString(argument);

        return precision === undefined
            ? text
            : splitIntoUnits(text, "grapheme", precision).join("");
    }

    const written = writeNumber({ argument, specifier, precision });
    if (written.startsWith("-") || written === "NaN") return written;
    if (flags.includes("+")) return `+${written}`;

    return flags.includes(" ") ? ` ${written}` : written;
}

/** The number for `%d`, `%i` or `%f`, before its flags. */
function writeNumber({
    argument,
    specifier,
    precision,
}: {
    argument: unknown;
    specifier: string;
    precision: number | undefined;
}): string {
    const number = safeNumber(argument);
    if (specifier === "f") {
        return precision === undefined
            ? String(number)
            : number.toFixed(precision);
    }

    // A `bigint` is whole already, and as a number it would lose digits.
    return String(typeof argument === "bigint" ? argument : Math.trunc(number));
}

/** `written` padded to the width, by at most `limit` characters. */
function padField({
    written,
    parsed,
    limit,
}: {
    written: string;
    parsed: ParsedSpecifierType;
    limit: number;
}): string {
    const { flags, width, specifier } = parsed;
    if (width === 0) return written;

    const count = Math.min(limit, Math.max(0, width - countUnits(written)));
    if (flags.includes("-")) return written + " ".repeat(count);

    const isNumber = specifier !== "s" && specifier !== "j";
    if (!isNumber || !flags.includes("0") || !/\d$/u.test(written)) {
        return " ".repeat(count) + written;
    }

    const sign = /^[-+ ]?/u.exec(written)![0];

    return sign + "0".repeat(count) + written.slice(sign.length);
}

/** Writes `value` as JSON, or `"undefined"` when JSON cannot encode it. */
function safeJson(value: unknown): string {
    try {
        return JSON.stringify(value) ?? "undefined";
    } catch {
        return "undefined";
    }
}

/** Reads `value` as a number, or `NaN` when it cannot be converted. */
function safeNumber(value: unknown): number {
    try {
        return Number(value);
    } catch {
        return Number.NaN;
    }
}
