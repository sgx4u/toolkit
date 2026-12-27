import { describe, expect, it, vi } from "vitest";
import type { PromptMessageType } from "../types/prompt-message.type.js";
import { compactMessages } from "./compact-messages.js";

const options = {
    countTokens: (text: string) => text.length,
    messageOverheadTokens: 0,
};
const messages: PromptMessageType[] = [
    { role: "system", content: "sys" },
    { role: "user", content: "aaaaaaaaaa" },
    {
        role: "assistant",
        content: [{ type: "toolCall", id: "1", name: "f", arguments: "{}" }],
    },
    { role: "tool", toolCallId: "1", content: "bbbb" },
    { role: "assistant", content: "cc" },
    { role: "user", content: "dd" },
];

describe("compactMessages", () => {
    it("returns a list that fits without calling summarize", async () => {
        const summarize = vi.fn(() => "s");

        await expect(
            compactMessages({
                ...options,
                messages,
                maxTokens: 100,
                summarize,
            }),
        ).resolves.toEqual(messages);
        expect(summarize).not.toHaveBeenCalled();
    });

    it("summarizes the older turns and keeps a call with its result", async () => {
        const summarize = vi.fn(async () => "sum");
        const result = await compactMessages({
            ...options,
            messages,
            maxTokens: 20,
            summaryTokens: 5,
            summarize,
        });

        expect(result).toEqual([
            messages[0],
            { role: "user", content: "sum" },
            ...messages.slice(2),
        ]);
        expect(summarize).toHaveBeenCalledWith([messages[1]]);
    });

    it("never starts the kept part with a tool result", async () => {
        const result = await compactMessages({
            ...options,
            messages,
            maxTokens: 14,
            summaryTokens: 3,
            summarize: () => "",
        });

        expect(result).toEqual([messages[0], ...messages.slice(4)]);
    });

    it("throws when nothing can fit, or the summary is too long", async () => {
        await expect(
            compactMessages({
                ...options,
                messages,
                maxTokens: 4,
                summarize: () => "s",
            }),
        ).rejects.toThrow("the newest turn, received 4");
        await expect(
            compactMessages({
                ...options,
                messages,
                maxTokens: 10,
                summaryTokens: 1,
                summarize: () => "x".repeat(50),
            }),
        ).rejects.toThrow("summary must fit");
        await expect(
            compactMessages({
                messages,
                maxTokens: 0,
                summarize: () => "",
            }),
        ).rejects.toThrow("maxTokens must be a positive integer");
        await expect(
            compactMessages({
                messages,
                maxTokens: 5,
                summaryTokens: -1,
                summarize: () => "",
            }),
        ).rejects.toThrow("summaryTokens must be a non-negative integer");
    });
});

describe("compactMessages with a summary of exactly summaryTokens", () => {
    const words = (count: number) => Array(count).fill("w").join(" ");
    const compact = (lengths: number[], summarize: () => string) =>
        compactMessages({
            messages: lengths.map((length) => ({
                role: "user" as const,
                content: words(length),
            })),
            maxTokens: 100,
            countTokens: (content) => content.split(" ").length,
            summarize,
        });

    it("keeps room for the overhead of the summary message", async () => {
        await expect(compact([100, 40, 30], () => words(25))).resolves.toEqual([
            { role: "user", content: words(25) },
            { role: "user", content: words(30) },
        ]);
    });

    it("fails before summarize when that room is not there", async () => {
        const summarize = vi.fn(() => words(25));

        await expect(compact([100, 71], summarize)).rejects.toThrow(
            "maxTokens must be at least",
        );
        expect(summarize).not.toHaveBeenCalled();
    });
});

describe("compactMessages with results that are not directly behind a call", () => {
    const compact = (list: PromptMessageType[], maxTokens: number) =>
        compactMessages({
            ...options,
            messages: list,
            maxTokens,
            summaryTokens: 0,
            summarize: () => "",
        });
    // The rule reads the value of a provider part, whoever wrote it.
    const part = (value: Record<string, unknown>) => ({
        type: "provider" as const,
        provider: "openai-responses" as const,
        value,
    });
    const user: PromptMessageType = { role: "user", content: "a".repeat(400) };
    const last: PromptMessageType = { role: "user", content: "dd" };

    it.each([
        [
            "a custom tool output",
            { type: "custom_tool_call", call_id: "c1", input: "p" },
            { type: "custom_tool_call_output", call_id: "c1", output: "ok" },
        ],
        [
            "an MCP approval",
            { type: "mcp_approval_request", id: "c1" },
            { type: "mcp_approval_response", approval_request_id: "c1" },
        ],
        [
            "a server tool result",
            { type: "server_tool_use", id: "c1" },
            { type: "web_search_tool_result", tool_use_id: "c1" },
        ],
    ])("keeps %s with its call", async (_, call, result) => {
        const list: PromptMessageType[] = [
            user,
            { role: "assistant", content: [part(call)] },
            { role: "assistant", content: "b".repeat(50) },
            { role: "assistant", content: [part(result)] },
            last,
        ];

        await expect(compact(list, 300)).resolves.toEqual(list.slice(1));
        await expect(compact(list, 40)).resolves.toEqual([last]);
    });

    it("keeps a tool message with a call that is further back", async () => {
        const list: PromptMessageType[] = [
            user,
            ...messages.slice(2, 3),
            { role: "user", content: "b".repeat(50) },
            ...messages.slice(3, 4),
            last,
        ];

        await expect(compact(list, 100)).resolves.toEqual(list.slice(1));
        await expect(compact(list, 40)).resolves.toEqual([last]);
    });

    it("cuts before an output whose call is not in the list", async () => {
        const output: PromptMessageType = {
            role: "assistant",
            content: [part({ type: "custom_tool_call_output", call_id: "c9" })],
        };

        await expect(compact([user, output, last], 100)).resolves.toEqual([
            output,
            last,
        ]);
    });
});
