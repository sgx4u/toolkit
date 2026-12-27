/**
 * Reads the arguments of a function that takes either a bare array or an
 * arguments object with `array` and optional fields.
 *
 * @example
 * readArrayArguments<{ array: number[]; by?: string }>([1, 2]) // { array: [1, 2] }
 */
export function readArrayArguments<
    Arguments extends { array: readonly unknown[] },
>(input: Arguments["array"] | Arguments): Arguments {
    return Array.isArray(input)
        ? ({ array: input } as unknown as Arguments)
        : (input as Arguments);
}
