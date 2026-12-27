import type {
    PromptMessageType,
    PromptToolCallPartType,
} from "../types/prompt-message.type.js";
import {
    getCallKey,
    getParts,
    getToolCalls,
    isEmptyText,
} from "../utils/message.util.js";
import type {
    MessageIssueType,
    MessageProblemType,
} from "./check-messages.type.js";

/** A call that still waits for its result. */
type OpenCallType = { call: PromptToolCallPartType; index: number };

/**
 * Lists what a provider would refuse in a message list.
 *
 * It reports empty messages, also ones with only empty texts unless they have
 * the audio of a Chat Completions reply, a first turn that is not the user's,
 * tool calls with no result directly after them, and results that answer no
 * such call. A result matches its call by id, or by name when there is no id. A
 * list that ends on an unanswered call is reported too. It does not check what
 * one provider alone requires, such as the image types it takes, and does not
 * look into provider parts, such as a custom tool call of the Responses API. A
 * valid list gives `[]`.
 *
 * @returns The problems, in the order of the messages they are on.
 * @example
 * checkMessages([{ role: "assistant", content: "Hello" }])
 * // [{ index: 0, problem: "firstNotUser" }]
 * checkMessages([{ role: "user", content: "Hi" }]) // []
 * @see {@link repairToolCalls} Fixes the tool call problems.
 * @see {@link normalizeMessages} Drops empty messages.
 */
export function checkMessages(
    messages: readonly PromptMessageType[],
): MessageIssueType[] {
    const issues: MessageIssueType[] = [];
    let open: OpenCallType[] = [];
    let isStarted = false;
    messages.forEach((message, index) => {
        if (message.role === "tool") {
            const key = getCallKey(message.toolCallId, message.name);
            const at = open.findIndex(
                ({ call }) => getCallKey(call.id, call.name) === key,
            );
            if (at === -1) {
                issues.push(
                    createIssue(
                        index,
                        "toolResultWithoutCall",
                        message.toolCallId,
                    ),
                );
            } else {
                open.splice(at, 1);
            }
        } else {
            reportOpenCalls(open, issues);
            open = getToolCalls(message).map((call) => ({ call, index }));
            // A Chat Completions reply can be audio alone.
            const hasAudio = message.providerFields?.["openai-chat"]?.["audio"];
            if (!hasAudio && getParts(message.content).every(isEmptyText)) {
                issues.push(createIssue(index, "emptyMessage"));
            }
        }
        if (!isStarted && message.role !== "system") {
            isStarted = true;
            if (message.role !== "user") {
                issues.push(createIssue(index, "firstNotUser"));
            }
        }
    });
    reportOpenCalls(open, issues);

    return issues.sort((first, second) => first.index - second.index);
}

/** One problem, with the call id when there is one. */
function createIssue(
    index: number,
    problem: MessageProblemType,
    toolCallId?: string,
): MessageIssueType {
    return toolCallId === undefined
        ? { index, problem }
        : { index, problem, toolCallId };
}

/** Adds a problem for each call that got no result. */
function reportOpenCalls(
    open: OpenCallType[],
    issues: MessageIssueType[],
): void {
    for (const { call, index } of open) {
        issues.push(createIssue(index, "toolCallWithoutResult", call.id));
    }
}
