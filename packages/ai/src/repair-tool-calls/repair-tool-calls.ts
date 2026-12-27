import type {
    PromptMessageType,
    PromptToolMessageType,
} from "../types/prompt-message.type.js";
import { getCallKey, getToolCalls } from "../utils/message.util.js";
import type { RepairToolCallsArgumentsType } from "./repair-tool-calls.type.js";

/** One tool call and where its result is, when there is one. */
type SlotType = {
    id: string | undefined;
    name: string;
    messageIndex: number;
    resultIndex?: number;
};

/**
 * Puts every tool result directly behind its call, fills in a result for a
 * call that has none, and drops a result that answers no call.
 *
 * A chat saved while a tool was running, such as after the user pressed stop,
 * is refused by providers on every later request. Provider parts are not looked
 * into, so a custom tool call of the Responses API with no output stays as it
 * is. A result matches its call by id, or by name when there is no id; it is
 * moved when it stands somewhere else, and a second result of one call is
 * dropped. A filled-in result is marked with `isError`. A valid list comes back
 * equal. The input is not changed, and messages that stay are the same objects.
 *
 * @example
 * repairToolCalls({
 *     messages: [{ role: "assistant", content: [{ type: "toolCall", id: "c1", name: "add", arguments: {} }] }],
 *     missingResult: "Stopped.",
 * })[1]
 * // { role: "tool", toolCallId: "c1", name: "add", content: "Stopped.", isError: true }
 * @see {@link checkMessages} Reports the problems without changing the list.
 */
export function repairToolCalls({
    messages,
    missingResult = "Cancelled: the tool call has no result.",
}: RepairToolCallsArgumentsType): PromptMessageType[] {
    const slots = messages.map((message, messageIndex) =>
        getToolCalls(message).map(({ id, name }): SlotType => ({
            id,
            name,
            messageIndex,
        })),
    );
    matchResults(messages, slots);

    return messages.flatMap((message, index) => {
        if (message.role === "tool") return [];
        const found = slots[index]!;

        return [
            message,
            ...found
                .flatMap(({ resultIndex }) =>
                    resultIndex === undefined ? [] : [resultIndex],
                )
                .sort((first, second) => first - second)
                .map((resultIndex) => messages[resultIndex]!),
            ...found
                .filter((slot) => slot.resultIndex === undefined)
                .map((slot) => createMissingResult(slot, missingResult)),
        ];
    });
}

/**
 * Gives each call the index of its result: first a result after the call, then,
 * for a call still open, a result that stands before it.
 */
function matchResults(
    messages: readonly PromptMessageType[],
    slots: SlotType[][],
): void {
    const waiting = new Map<string, SlotType[]>();
    const early: { key: string; index: number }[] = [];
    messages.forEach((message, index) => {
        const added = new Map<string, SlotType[]>();
        for (const slot of slots[index]!) {
            const key = getCallKey(slot.id, slot.name);
            const list = added.get(key) ?? [];
            list.push(slot);
            added.set(key, list);
        }
        for (const [key, list] of added) waiting.set(key, list);
        if (message.role !== "tool") return;

        const key = getCallKey(message.toolCallId, message.name);
        const slot = waiting.get(key)?.shift();
        if (slot !== undefined) slot.resultIndex = index;
        // Behind an answered call of this key, it is a second result.
        else if (!waiting.has(key)) early.push({ key, index });
    });

    const open = new Map<string, SlotType[]>();
    for (const slot of slots.flat()) {
        if (slot.resultIndex !== undefined) continue;
        const key = getCallKey(slot.id, slot.name);
        const list = open.get(key) ?? [];
        list.push(slot);
        open.set(key, list);
    }
    for (const { key, index } of early) {
        const list = open.get(key);
        while (list?.[0] && list[0].messageIndex < index) list.shift();
        const slot = list?.shift();
        if (slot) slot.resultIndex = index;
    }
}

/** The result of a call that has none. */
function createMissingResult(
    { id, name }: SlotType,
    content: string,
): PromptToolMessageType {
    return { role: "tool", toolCallId: id, name, content, isError: true };
}
