import { describe, expect, it } from "vitest";
import type { PromptMessageType } from "../types/prompt-message.type.js";
import { checkMessages } from "../check-messages/check-messages.js";
import { repairToolCalls } from "./repair-tool-calls.js";

const calls = (...ids: string[]): PromptMessageType => ({
    role: "assistant",
    content: ids.map((id) => ({
        type: "toolCall",
        id,
        name: "f",
        arguments: {},
    })),
});
const result = (id: string): PromptMessageType => ({
    role: "tool",
    toolCallId: id,
    content: id,
});
const user: PromptMessageType = { role: "user", content: "u" };

describe("repairToolCalls", () => {
    it("returns a valid list equal, keeping the result order", () => {
        const messages = [user, calls("1", "2"), result("2"), result("1")];

        expect(repairToolCalls({ messages })).toEqual(messages);
    });

    it("fills a missing result and drops one with no call", () => {
        const repaired = repairToolCalls({
            messages: [user, result("9"), calls("1", "2"), result("2"), user],
        });

        expect(repaired).toEqual([
            user,
            calls("1", "2"),
            result("2"),
            {
                role: "tool",
                toolCallId: "1",
                name: "f",
                content: "Cancelled: the tool call has no result.",
                isError: true,
            },
            user,
        ]);
        expect(checkMessages(repaired)).toEqual([]);
    });

    it("moves a late or early result behind its call", () => {
        expect(
            repairToolCalls({
                messages: [user, result("1"), calls("1"), user],
            }),
        ).toEqual([user, calls("1"), result("1"), user]);
        expect(
            repairToolCalls({
                messages: [user, calls("1"), user, result("1")],
            }),
        ).toEqual([user, calls("1"), result("1"), user]);
    });

    it("matches a repeated id to the nearest call and drops a duplicate", () => {
        const messages = [
            user,
            calls("1"),
            result("1"),
            calls("1"),
            result("1"),
            result("1"),
        ];

        expect(repairToolCalls({ messages })).toEqual(messages.slice(0, 5));
    });

    it("handles a long chat quickly", () => {
        const messages = Array.from({ length: 30_000 }, (_, index) =>
            index % 2 ? result("x") : calls("y"),
        );
        const started = Date.now();
        expect(repairToolCalls({ messages })).toHaveLength(30_000);
        expect(Date.now() - started).toBeLessThan(5000);
    });
});

describe("repairToolCalls with a reused id", () => {
    it("drops a second result and does not give it to a later call", () => {
        const call = {
            role: "assistant" as const,
            content: [
                {
                    type: "toolCall" as const,
                    id: "call_0",
                    name: "add",
                    arguments: {},
                },
            ],
        };
        const result = (content: string) => ({
            role: "tool" as const,
            toolCallId: "call_0",
            content,
        });
        const repaired = repairToolCalls({
            messages: [
                call,
                result("A"),
                result("A dup"),
                { role: "user", content: "Again" },
                call,
            ],
            missingResult: "Stopped.",
        });

        expect(
            repaired.flatMap((message) =>
                message.role === "tool" ? [message.content] : [],
            ),
        ).toEqual(["A", "Stopped."]);
    });
});
