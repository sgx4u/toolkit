import { reviveLargeInteger } from "../utils/large-integer.util.js";
import type { ParseJsonArgumentsType } from "./parse-json.type.js";

/**
 * Parses JSON text, and returns `undefined` instead of throwing.
 *
 * It takes the text alone, or an object with the text and an option.
 * `__proto__` keys are dropped, so the result is safe to merge into another
 * object. Text that is not JSON returns `undefined`, which no JSON text parses
 * to. Nothing is repaired. A byte order mark at the start, which some editors
 * save in a file, is skipped.
 *
 * A number is read as a JavaScript number, so an integer beyond
 * `Number.MAX_SAFE_INTEGER`, such as a 64-bit id, is rounded without any sign.
 * Set `isKeepingLargeIntegers` to read it as a `bigint`.
 *
 * @throws Error when `isKeepingLargeIntegers` is set and the engine does not
 * give a reviver the source text of a number.
 * @example
 * parseJson('{"a": 1, "__proto__": {}}'); // { a: 1 }
 * parseJson("{a: 1}"); // undefined
 * parseJson("12345678901234567890"); // 12345678901234567000
 * parseJson({ text: '{"id": 12345678901234567890}', isKeepingLargeIntegers: true }); // { id: 12345678901234567890n }
 * @see {@link stringifyJson} Writes a `bigint` back as a number.
 * @see {@link repairJson}
 * @see {@link findJsonError}
 * @see {@link parseJsonc} Accepts comments and trailing commas.
 */
export function parseJson(argument: string | ParseJsonArgumentsType): unknown {
    const { text, isKeepingLargeIntegers }: ParseJsonArgumentsType =
        typeof argument === "string" ? { text: argument } : argument;
    if (isKeepingLargeIntegers) assertSourceText();

    const json = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
    try {
        // A reviver slows the parse, so it is used only when the key can occur,
        // also with an escape of one of its letters such as `\u005f`, or an
        // integer of 16 digits or more is to be kept.
        const isRevived =
            /__proto__|\\u00[5-7]/.test(json) ||
            (isKeepingLargeIntegers && /\d{16}/.test(json));
        if (!isRevived) return JSON.parse(json);

        return JSON.parse(
            json,
            (key, value: unknown, context?: { source?: string }) => {
                if (key === "__proto__") return undefined;

                return isKeepingLargeIntegers
                    ? reviveLargeInteger(key, value, context)
                    : value;
            },
        );
    } catch {
        return undefined;
    }
}

/** Throws when a reviver is not given the source text of a value. */
function assertSourceText(): void {
    const source = JSON.parse(
        "0",
        (_key, _value, context?: { source?: string }) => context?.source,
    ) as unknown;
    if (source !== "0") {
        throw new Error(
            "parseJson: isKeepingLargeIntegers needs an engine that gives a JSON.parse reviver the source text",
        );
    }
}
