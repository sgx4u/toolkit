import type {
    PromptMessageType,
    PromptPartType,
    PromptProviderType,
    PromptToolCallPartType,
} from "../types/prompt-message.type.js";
import { isNode } from "./node.util.js";
import type { NodeType } from "./node.util.js";

/** The content of a message as a list of parts; an empty string gives none. */
export function getParts(content: string | PromptPartType[]): PromptPartType[] {
    if (typeof content !== "string") return content;

    return content === "" ? [] : [{ type: "text", text: content }];
}

/** The tool calls of a message, in order. */
export function getToolCalls(
    message: PromptMessageType,
): PromptToolCallPartType[] {
    if (message.role !== "assistant" || typeof message.content === "string") {
        return [];
    }

    return message.content.filter((part) => part.type === "toolCall");
}

/** What a result is matched to its call by: the id, or the name without one. */
export function getCallKey(
    id: string | undefined,
    name: string | undefined,
): string {
    return id === undefined ? `name:${name}` : `id:${id}`;
}

/** Whether a part is a text with nothing in it and nothing attached. */
export function isEmptyText(part: PromptPartType): boolean {
    return (
        part.type === "text" &&
        part.text === "" &&
        part.thoughtSignature === undefined &&
        part.providerFields === undefined
    );
}

/**
 * `base` with the fields a provider kept, merging objects one level deep. A
 * kept `role`, such as `developer`, replaces only `system`, so a message whose
 * role was changed is written with its new one.
 */
export function addProviderFields(
    base: NodeType,
    holder: { providerFields?: Partial<Record<PromptProviderType, NodeType>> },
    provider: PromptProviderType,
): NodeType {
    const result: NodeType = { ...base };
    for (const [key, value] of Object.entries(
        holder.providerFields?.[provider] ?? {},
    )) {
        const current = result[key];
        if (key === "role" && current !== undefined && current !== "system") {
            continue;
        }

        result[key] =
            isNode(current) && isNode(value) ? { ...value, ...current } : value;
    }

    return result;
}

/**
 * The blocks or parts of a message with its fields for a provider on the one
 * at `at`, since these formats have no place for them on a message.
 */
export function addMessageFields<BlockType extends NodeType>(
    blocks: BlockType[],
    message: PromptMessageType,
    provider: PromptProviderType,
    at?: number,
): BlockType[] {
    const last = at ?? blocks.length - 1;
    const block = blocks[last];
    if (block === undefined) return blocks;
    const result = [...blocks];
    result[last] = addProviderFields(block, message, provider) as BlockType;

    return result;
}

/**
 * The id of a tool call or result, for a format that cannot do without.
 *
 * @throws {@link RangeError} When there is none.
 */
export function requireCallId(
    functionName: string,
    id: string | undefined,
): string {
    if (id === undefined) {
        throw new RangeError(
            `${functionName}: id of a tool call must be a string, received undefined`,
        );
    }

    return id;
}

/** The arguments of a call as JSON text; a string is that text already. */
export function writeArguments(value: unknown): string {
    return typeof value === "string" ? value : JSON.stringify(value ?? {});
}

/** The arguments of a call as an object, parsed when they are JSON text. */
export function readArgumentsObject(
    functionName: string,
    value: unknown,
): NodeType {
    let parsed: unknown = value ?? {};
    if (typeof parsed === "string") {
        try {
            parsed = JSON.parse(parsed === "" ? "{}" : parsed) as unknown;
        } catch {
            parsed = value;
        }
    }
    if (!isNode(parsed)) {
        throw new RangeError(
            `${functionName}: arguments of a tool call must be an object, received ${JSON.stringify(value)}`,
        );
    }

    return parsed;
}

/** The error for a part a converter has no place for. */
export function createPartError(
    functionName: string,
    part: PromptPartType,
    role: string,
): RangeError {
    const kind =
        part.type === "provider" || part.type === "reasoning"
            ? `${part.provider} ${part.type}`
            : part.type;

    return new RangeError(
        `${functionName}: messages must hold only parts this provider takes, received a ${kind} part in a ${role} message`,
    );
}
