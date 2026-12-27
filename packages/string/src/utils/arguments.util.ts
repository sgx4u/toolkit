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

/**
 * Reads the arguments of a function that takes either the bare list of texts
 * or an arguments object with `texts` and optional fields.
 *
 * @example
 * readTextsArguments<{ texts: readonly string[] }>(["a"]) // { texts: ["a"] }
 */
export function readTextsArguments<
    Arguments extends { texts: readonly string[] },
>(input: readonly string[] | Arguments): Arguments {
    return Array.isArray(input)
        ? ({ texts: input } as unknown as Arguments)
        : (input as Arguments);
}
