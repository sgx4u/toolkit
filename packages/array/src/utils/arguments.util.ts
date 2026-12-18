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

/**
 * Reads the arguments of a function that takes either a bare list of arrays or
 * an arguments object with `arrays` and optional fields.
 *
 * @example
 * readArraysArguments<{ arrays: number[][] }>([[1], [2]]) // { arrays: [[1], [2]] }
 */
export function readArraysArguments<
    Arguments extends { arrays: readonly (readonly unknown[])[] },
>(input: Arguments["arrays"] | Arguments): Arguments {
    return Array.isArray(input)
        ? ({ arrays: input } as unknown as Arguments)
        : (input as Arguments);
}
