/**
 * Turns a message into the text that is counted. When its `content` is a
 * string, that is the string, followed by `tool_calls` and `function_call` as
 * JSON when the message has them. Any other message is the whole message as
 * JSON, so the arguments and the output of an item such as `function_call` or
 * `function_call_output` are counted.
 */
export function readMessageText(message: object): string {
    const {
        content,
        tool_calls: toolCalls,
        function_call: functionCall,
    } = message as {
        content?: unknown;
        tool_calls?: unknown;
        function_call?: unknown;
    };
    if (typeof content !== "string") return JSON.stringify(message);
    const calls = [toolCalls, functionCall]
        .filter((call) => call !== undefined && call !== null)
        .map((call) => JSON.stringify(call));

    return [content, ...calls].join("\n");
}

/**
 * Makes the default `canStartRun` of one history. A run or a chunk may start
 * at a message that `canStartAtMessage` allows, unless an item at or after it
 * answers a call before it, as `findSplittingStarts` finds by their ids. The
 * history is read once here, so asking about every message stays linear.
 */
export function createStartCheck(
    history: readonly object[],
): (message: object, index: number, messages: readonly object[]) => boolean {
    const splitting = findSplittingStarts(history);

    return (message, index, messages) =>
        !splitting.has(index) && canStartAtMessage(message, index, messages);
}

/**
 * Tells whether kept or chunked messages may start at this one. A tool result
 * may not, so it stays with the call it answers. A tool result is a message
 * with the `role` `"tool"` or `"function"`, a message whose `content` holds a
 * `tool_result` or Bedrock `toolResult` block, a message whose `parts` hold a
 * `functionResponse`, or an item whose `type` ends in `_output`, such as
 * `function_call_output` or `tool_search_output`, or an
 * `mcp_approval_response`, which answers a request. A `_call` item right after
 * another one may not either, because calls made together are answered after
 * the last of them. Nor may an item right after a `reasoning` item, or a
 * `_call` item that only assistant messages separate from one, because an API
 * can refuse one without the other.
 */
export function canStartAtMessage(
    message: object,
    index = 0,
    messages: readonly object[] = [],
): boolean {
    const { role, content, parts } = message as {
        role?: unknown;
        content?: unknown;
        parts?: unknown;
    };
    if (role === "tool" || role === "function") return false;
    if (Array.isArray(content) && content.some(isToolResultBlock)) return false;
    if (Array.isArray(parts) && parts.some(isFunctionResponsePart)) {
        return false;
    }

    const type = readType(message);
    if (type.endsWith("_output") || type === "mcp_approval_response") {
        return false;
    }

    const previous = messages[index - 1];
    if (previous === undefined) return true;
    const previousType = readType(previous);
    if (previousType === "reasoning") return false;
    if (!type.endsWith("_call")) return true;
    if (previousType.endsWith("_call")) return false;
    let before = index - 1;
    while (isAssistantMessage(messages[before])) before -= 1;
    const opening = messages[before];

    return opening === undefined || readType(opening) !== "reasoning";
}

/**
 * Lists the indexes where a start would leave a call behind and keep an item
 * that answers it. The two are found by the id they share, whatever their
 * types are. A `call_id` names an earlier item with that `call_id`. Any other
 * id that `readIds` lists as an answer names an earlier id it lists as a call.
 * Two items that only have the same `id` are not joined.
 */
function findSplittingStarts(history: readonly object[]): Set<number> {
    const callIndexes = new Map<string, number>();
    const idIndexes = new Map<string, number>();
    const answerIndexes = new Map<number, number>();
    const answer = (callIndex: number | undefined, index: number): void => {
        if (callIndex !== undefined) answerIndexes.set(callIndex, index);
    };
    for (const [index, item] of history.entries()) {
        const { call_id } = item as { call_id?: unknown };
        if (typeof call_id === "string") {
            const callIndex = callIndexes.get(call_id);
            // A `_call` item with a used `call_id` is a new call, not an answer.
            if (callIndex === undefined || readType(item).endsWith("_call")) {
                callIndexes.set(call_id, index);
            } else answer(callIndex, index);
        }

        for (const part of listIdParts(item)) {
            const { calls, answers } = readIds(part);
            for (const id of calls) {
                if (typeof id === "string") idIndexes.set(id, index);
            }
            for (const id of answers) {
                answer(idIndexes.get(id as string), index);
            }
        }
    }

    const splitting = new Set<number>();
    // The last answer of the calls before `index`.
    let openUntil = -1;
    for (let index = 0; index < history.length; index += 1) {
        if (openUntil >= index) splitting.add(index);
        openUntil = Math.max(openUntil, answerIndexes.get(index) ?? -1);
    }

    return splitting;
}

/** Lists an item and the blocks of its `content`, `parts` and `tool_calls`. */
function listIdParts(item: object): object[] {
    const {
        content,
        parts,
        tool_calls: toolCalls,
    } = item as {
        content?: unknown;
        parts?: unknown;
        tool_calls?: unknown;
    };
    const nested = [content, parts, toolCalls].flatMap((list): unknown[] =>
        Array.isArray(list) ? list : [],
    );

    return [
        item,
        ...nested.filter(
            (part): part is object => typeof part === "object" && part !== null,
        ),
    ];
}

/**
 * Reads the ids a part gives to a call and the ids it answers. Bedrock and
 * Gemini put them one level down, in `toolUse`, `toolResult`, `functionCall`
 * and `functionResponse`.
 */
function readIds(part: object): { calls: unknown[]; answers: unknown[] } {
    const {
        id,
        tool_use_id,
        tool_call_id,
        toolCallId,
        approval_request_id,
        toolUse,
        toolResult,
        functionCall,
        functionResponse,
    } = part as {
        id?: unknown;
        tool_use_id?: unknown;
        tool_call_id?: unknown;
        toolCallId?: unknown;
        approval_request_id?: unknown;
        toolUse?: { toolUseId?: unknown };
        toolResult?: { toolUseId?: unknown };
        functionCall?: { id?: unknown };
        functionResponse?: { id?: unknown };
    };

    return {
        calls: [id, toolUse?.toolUseId, functionCall?.id],
        answers: [
            tool_use_id,
            tool_call_id,
            toolCallId,
            approval_request_id,
            toolResult?.toolUseId,
            functionResponse?.id,
        ],
    };
}

/** Tells whether a block of a message's content is a tool result. */
function isToolResultBlock(block: unknown): boolean {
    return (
        typeof block === "object" &&
        block !== null &&
        (readType(block) === "tool_result" || "toolResult" in block)
    );
}

/** Tells whether a part of a message holds a Gemini `functionResponse`. */
function isFunctionResponsePart(part: unknown): boolean {
    return (
        typeof part === "object" && part !== null && "functionResponse" in part
    );
}

/** Tells whether an item is a message that the model wrote. */
function isAssistantMessage(item: object | undefined): boolean {
    return (
        item !== undefined &&
        readType(item) === "message" &&
        (item as { role?: unknown }).role === "assistant"
    );
}

/** Reads the `type` of an item, or `""` when it has no string one. */
function readType(item: object): string {
    const { type } = item as { type?: unknown };

    return typeof type === "string" ? type : "";
}
