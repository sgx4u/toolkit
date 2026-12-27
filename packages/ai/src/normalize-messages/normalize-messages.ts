import type { PromptMessageType } from "../types/prompt-message.type.js";
import { getParts, isEmptyText } from "../utils/message.util.js";

/**
 * Drops empty messages and empty texts, and merges neighbouring messages of
 * one role.
 *
 * System, user and assistant messages merge with their neighbour of the same
 * role: two strings are joined by a blank line, and lists of parts are joined
 * end to end. A message with `providerFields`, such as a user `name`, is left
 * as it is, empty content and empty texts included. Tool results are never
 * merged or dropped, since each answers its own call. A message left alone is
 * the same object.
 *
 * @example
 * normalizeMessages([
 *     { role: "user", content: "Hi" },
 *     { role: "assistant", content: "" },
 *     { role: "user", content: "Anyone?" },
 * ])
 * // [{ role: "user", content: "Hi\n\nAnyone?" }]
 * @see {@link checkMessages} Lists what a provider would refuse.
 * @see {@link repairToolCalls} Puts every tool result behind its call.
 */
export function normalizeMessages(
    messages: readonly PromptMessageType[],
): PromptMessageType[] {
    const result: PromptMessageType[] = [];
    for (const message of messages) {
        const kept = dropEmptyText(message);
        if (kept === undefined) continue;
        const previous = result.at(-1);
        if (previous !== undefined && canMerge(previous, kept)) {
            result[result.length - 1] = mergeMessages(previous, kept);
        } else {
            result.push(kept);
        }
    }

    return result;
}

/** The message without its empty texts, or nothing when it says nothing. */
function dropEmptyText(
    message: PromptMessageType,
): PromptMessageType | undefined {
    if (message.role === "tool" || message.providerFields) return message;
    if (typeof message.content === "string") {
        return message.content === "" ? undefined : message;
    }

    const content = getParts(message.content).filter(
        (part) => !isEmptyText(part),
    );
    if (content.length === 0) return undefined;
    if (content.length === message.content.length) return message;

    return { ...message, content } as PromptMessageType;
}

/** Whether two neighbouring messages can be one. */
function canMerge(
    first: PromptMessageType,
    second: PromptMessageType,
): boolean {
    return (
        first.role === second.role &&
        first.role !== "tool" &&
        !first.providerFields &&
        !second.providerFields
    );
}

/** One message with the content of both. */
function mergeMessages(
    first: PromptMessageType,
    second: PromptMessageType,
): PromptMessageType {
    const content =
        typeof first.content === "string" && typeof second.content === "string"
            ? `${first.content}\n\n${second.content}`
            : getParts(first.content).concat(getParts(second.content));

    return { role: first.role, content } as PromptMessageType;
}
