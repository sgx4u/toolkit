import type { LlmToolCallType } from "../read-llm-response/read-llm-response.type.js";
import { toText } from "./node.util.js";

/** A tool call whose arguments arrive as JSON text. */
export function readJsonCall(
    id: unknown,
    name: unknown,
    sent: unknown,
): LlmToolCallType {
    // Some servers send the arguments as an object, not as its JSON text.
    const text =
        typeof sent === "object" && sent !== null
            ? JSON.stringify(sent)
            : (sent ?? "");
    const call = createCall(id, name, text);
    // Some servers send no text for a tool without arguments.
    if (text === "") return { ...call, arguments: {} };
    try {
        return { ...call, arguments: JSON.parse(toText(text)) as unknown };
    } catch {
        return { ...call, isValidArguments: false };
    }
}

/** A tool call whose arguments are used as they are. */
export function createCall(
    id: unknown,
    name: unknown,
    value: unknown,
): LlmToolCallType {
    return {
        id: typeof id === "string" ? id : undefined,
        name: toText(name),
        arguments: value,
        isValidArguments: true,
    };
}
