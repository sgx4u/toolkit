import type { PromptToolMessageType } from "../types/prompt-message.type.js";
import type { CreateToolResultMessageArgumentsType } from "./create-tool-result-message.type.js";

/**
 * Creates the message that answers a tool call, writing the result as text.
 *
 * A string stays as it is. An `Error` is written as `name: message` and marks
 * the message with `isError`. Any other value is written as JSON, and
 * `undefined` as `""`.
 *
 * @throws {@link TypeError} When the result cannot be written as JSON, such as a cycle or a `bigint`.
 * @example
 * createToolResultMessage({ toolCall: { id: "c1", name: "add" }, result: { sum: 3 } })
 * // { role: "tool", toolCallId: "c1", name: "add", content: '{"sum":3}' }
 * createToolResultMessage({ toolCall: { id: "c1", name: "add" }, result: new RangeError("too big") })
 * // { role: "tool", toolCallId: "c1", name: "add", content: "RangeError: too big", isError: true }
 * @see {@link createMcpToolResultMessage} For the result of an MCP tool.
 * @see {@link repairToolCalls} Answers the calls that never got a result.
 */
export function createToolResultMessage({
    toolCall,
    result,
}: CreateToolResultMessageArgumentsType): PromptToolMessageType {
    const message: PromptToolMessageType = {
        role: "tool",
        toolCallId: toolCall.id,
        name: toolCall.name,
        content: "",
    };
    if (result instanceof Error) {
        message.content = `${result.name}: ${result.message}`;
        message.isError = true;
    } else if (typeof result === "string") {
        message.content = result;
    } else {
        message.content = JSON.stringify(result) ?? "";
    }

    return message;
}
