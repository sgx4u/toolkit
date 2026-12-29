/**
 * The parsed arguments of a tool call, or the text when it is not JSON, holds
 * an integer a number cannot keep, or is a JSON string, which would be read as
 * JSON text on the way back.
 */
export function parseArguments(text: string): unknown {
    if (text === "") return {};
    const value = parseExactJson(text);

    return value === undefined || typeof value === "string" ? text : value;
}

/**
 * The value of a JSON text, or `undefined` when it is not JSON or holds an
 * integer too large for a number to keep exactly.
 */
export function parseExactJson(text: string): unknown {
    let isExact = true;
    try {
        const value = JSON.parse(text, (key, inner: unknown) => {
            if (Number.isInteger(inner) && !Number.isSafeInteger(inner)) {
                isExact = false;
            }

            return inner;
        }) as unknown;

        return isExact ? value : undefined;
    } catch {
        return undefined;
    }
}
