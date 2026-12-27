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
 * Refuses a limit that would allow nothing or compare as always false. `label`
 * names the function and the argument.
 *
 * @throws {@link RangeError} When the limit is neither a positive integer nor
 * `Infinity`.
 *
 * @example
 * assertLimit("readZip: maximumFiles", 0) // throws
 */
export function assertLimit(label: string, value: number): void {
    if (value === Number.POSITIVE_INFINITY) return;
    if (Number.isInteger(value) && value >= 1) return;

    throw new RangeError(
        `${label} must be a positive integer or Infinity, received ${value}`,
    );
}
