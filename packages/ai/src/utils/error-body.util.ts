import { isNode } from "./node.util.js";

/** An error object found in a body, and what held it. */
export type ErrorBodyType = {
    /** The object under `error`. */
    error: Record<string, unknown>;
    /** The object that has the `error` field. */
    body: Record<string, unknown>;
    /** The HTTP status of an SDK error, when the value has one. */
    status: number | undefined;
};

/**
 * Finds the `error` object in a parsed body, body text, an array around a
 * body or the error an SDK throws, or gives `undefined`.
 */
export function readErrorBody(
    value: unknown,
    depth = 0,
): ErrorBodyType | undefined {
    if (depth > 3) return undefined;
    if (typeof value === "string") {
        return readErrorBody(parseBodyText(value), depth + 1);
    }
    if (Array.isArray(value)) return readErrorBody(value[0], depth + 1);
    if (!isNode(value)) return undefined;

    const { error, message } = value;
    const status =
        typeof value["status"] === "number" ? value["status"] : undefined;
    // The Anthropic SDK keeps the whole body, not the error, under `error`.
    const isBody =
        isNode(error) && error["type"] === "error" && isNode(error["error"]);
    if (isNode(error) && !isBody) {
        return { error, body: value, status };
    }

    // The Google SDK writes the body as JSON text in `message`.
    const found = readErrorBody(
        isNode(error) ? error : typeof message === "string" ? message : null,
        depth + 1,
    );

    return found && { ...found, status: status ?? found.status };
}

/** Parses the JSON in body text, which an SDK may put a few words before. */
function parseBodyText(text: string): unknown {
    const start = text.search(/[[{]/);
    if (start === -1) return undefined;
    try {
        return JSON.parse(text.slice(start)) as unknown;
    } catch {
        return undefined;
    }
}
