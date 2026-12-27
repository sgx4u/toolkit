/**
 * What is wrong: `"emptyMessage"` a message with nothing in it,
 * `"firstNotUser"` the first message after the system text is not the user's,
 * `"toolCallWithoutResult"` a call with no result directly after it, and
 * `"toolResultWithoutCall"` a result that answers no call just before it.
 */
export type MessageProblemType =
    | "emptyMessage"
    | "firstNotUser"
    | "toolCallWithoutResult"
    | "toolResultWithoutCall";

/** One thing a provider would refuse. */
export type MessageIssueType = {
    /** The index of the message in the list. */
    index: number;
    /** What is wrong with it. */
    problem: MessageProblemType;
    /** The id of the tool call, for a problem with a call or a result. */
    toolCallId?: string;
};
