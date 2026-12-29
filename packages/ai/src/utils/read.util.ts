import type {
    PromptProviderFieldsType,
    PromptProviderType,
} from "../types/prompt-message.type.js";
import { isNode } from "./node.util.js";
import type { NodeType } from "./node.util.js";

/** The data and media type of a `data:` URL with Base64. */
const dataUrlPattern = /^data:([^;,]+);base64,/;

/** The value as an object, or the error for input that is not one. */
export function requireNode(
    functionName: string,
    argument: string,
    value: unknown,
): NodeType {
    if (!isNode(value)) {
        throw createReadError(functionName, argument, "an object", value);
    }

    return value;
}

/** The value as a string, or the error for input that is not one. */
export function requireText(
    functionName: string,
    argument: string,
    value: unknown,
): string {
    if (typeof value !== "string") {
        throw createReadError(functionName, argument, "a string", value);
    }

    return value;
}

/** The error for input that does not have the provider's shape. */
export function createReadError(
    functionName: string,
    argument: string,
    requirement: string,
    value: unknown,
): RangeError {
    // Cut short, as the value may be a whole file or a user's text.
    const json = String(JSON.stringify(value));
    const received = json.length > 100 ? `${json.slice(0, 100)}…` : json;

    return new RangeError(
        `${functionName}: ${argument} must be ${requirement}, received ${received}`,
    );
}

/**
 * The fields of `node` the neutral shape did not take, as `providerFields`, or
 * nothing to spread when there are none. Absent, `null` and empty list values
 * are not kept.
 */
export function keepFields(
    provider: PromptProviderType,
    node: NodeType,
    taken: string[],
): { providerFields?: PromptProviderFieldsType } {
    const entries = Object.entries(node).filter(
        ([key, value]) =>
            !taken.includes(key) &&
            value !== undefined &&
            value !== null &&
            !(Array.isArray(value) && value.length === 0),
    );

    return entries.length === 0
        ? {}
        : { providerFields: { [provider]: Object.fromEntries(entries) } };
}

/** The Base64 and media type of a `data:` URL, or nothing for another URL. */
export function readDataUrl(
    url: string,
): { data: string; mediaType: string } | undefined {
    const match = dataUrlPattern.exec(url);

    return match
        ? { data: url.slice(match[0].length), mediaType: match[1]! }
        : undefined;
}
