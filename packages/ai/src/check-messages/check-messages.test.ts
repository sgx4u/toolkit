import { describe, expect, it } from "vitest";
import type { PromptMessageType } from "../types/prompt-message.type.js";
import { checkMessages } from "./check-messages.js";

const call = (id: string | undefined, name = "f") =>
    ({ type: "toolCall", id, name, arguments: {} }) as const;

describe("checkMessages", () => {
    it("accepts a valid chat with parallel calls in any result order", () => {
        const messages: PromptMessageType[] = [
            { role: "system", content: "s" },
            { role: "user", content: "u" },
            { role: "assistant", content: [call("1"), call("2")] },
            { role: "tool", toolCallId: "2", content: "b" },
            { role: "tool", toolCallId: "1", content: "" },
            { role: "assistant", content: [call(undefined, "g")] },
            { role: "tool", toolCallId: undefined, name: "g", content: "x" },
        ];

        expect(checkMessages(messages)).toEqual([]);
    });

    it("reports each problem at its message", () => {
        expect(
            checkMessages([
                { role: "assistant", content: [call("1")] },
                { role: "user", content: "" },
                { role: "tool", toolCallId: "1", content: "late" },
                { role: "assistant", content: [call("2")] },
            ]),
        ).toEqual([
            { index: 0, problem: "firstNotUser" },
            { index: 0, problem: "toolCallWithoutResult", toolCallId: "1" },
            { index: 1, problem: "emptyMessage" },
            { index: 2, problem: "toolResultWithoutCall", toolCallId: "1" },
            { index: 3, problem: "toolCallWithoutResult", toolCallId: "2" },
        ]);
    });

    it("gives nothing for an empty list", () => {
        expect(checkMessages([])).toEqual([]);
    });
});

describe("checkMessages with empty text parts", () => {
    it("reports a message whose texts are all empty", () => {
        expect(
            checkMessages([
                { role: "user", content: [{ type: "text", text: "" }] },
            ]),
        ).toEqual([{ index: 0, problem: "emptyMessage" }]);
    });

    it("takes the audio of a reply as content", () => {
        expect(
            checkMessages([
                { role: "user", content: "Hi" },
                {
                    role: "assistant",
                    content: "",
                    providerFields: { "openai-chat": { audio: { id: "a1" } } },
                },
            ]),
        ).toEqual([]);
    });
});
