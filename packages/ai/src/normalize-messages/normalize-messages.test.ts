import { describe, expect, it } from "vitest";
import type { PromptMessageType } from "../types/prompt-message.type.js";
import { normalizeMessages } from "./normalize-messages.js";

describe("normalizeMessages", () => {
    it("drops empty messages and merges neighbours", () => {
        expect(
            normalizeMessages([
                { role: "system", content: "A" },
                { role: "system", content: "B" },
                { role: "user", content: "Hi" },
                { role: "assistant", content: [] },
                { role: "user", content: [{ type: "text", text: "Anyone?" }] },
            ]),
        ).toEqual([
            { role: "system", content: "A\n\nB" },
            {
                role: "user",
                content: [
                    { type: "text", text: "Hi" },
                    { type: "text", text: "Anyone?" },
                ],
            },
        ]);
    });

    it("keeps tool results and named messages apart", () => {
        const messages: PromptMessageType[] = [
            {
                role: "user",
                content: "a",
                providerFields: { "openai-chat": { name: "ann" } },
            },
            { role: "user", content: "b" },
            { role: "tool", toolCallId: "1", content: "" },
            { role: "tool", toolCallId: "2", content: "" },
        ];
        const result = normalizeMessages(messages);

        expect(result).toEqual(messages);
        expect(result[0]).toBe(messages[0]);
    });

    it("removes an empty text beside another part", () => {
        expect(
            normalizeMessages([
                {
                    role: "user",
                    content: [
                        { type: "text", text: "" },
                        { type: "image", url: "u" },
                    ],
                },
            ]),
        ).toEqual([{ role: "user", content: [{ type: "image", url: "u" }] }]);
    });
});
