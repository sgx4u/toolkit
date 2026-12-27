/**
 * Reads the arguments of a function that takes either the bare text or an
 * arguments object with `text` and optional fields.
 *
 * @example
 * readTextArguments<{ text: string; locale?: string }>("a") // { text: "a" }
 */
export function readTextArguments<Arguments extends { text: string }>(
    input: string | Arguments,
): Arguments {
    return typeof input === "string" ? ({ text: input } as Arguments) : input;
}
