import { describe, expect, it } from "vitest";
import {
    canStartAtMessage,
    createStartCheck,
    readMessageText,
} from "./provider-messages.util.js";

describe("readMessageText", () => {
    it("reads a string content", () => {
        expect(readMessageText({ role: "user", content: "Hi" })).toBe("Hi");
    });

    it("adds the calls of a message to its string content", () => {
        const toolCalls = [{ id: "1", function: { arguments: "{}" } }];
        const functionCall = { name: "f", arguments: "{}" };

        expect(readMessageText({ content: "", tool_calls: toolCalls })).toBe(
            `\n${JSON.stringify(toolCalls)}`,
        );
        expect(
            readMessageText({
                content: "Hi",
                function_call: functionCall,
                tool_calls: null,
            }),
        ).toBe(`Hi\n${JSON.stringify(functionCall)}`);
    });

    it("counts the arguments and output text of Responses items", () => {
        const items = [
            { type: "function_call", arguments: "city" },
            { type: "function_call_output", output: "sunny" },
            { type: "message", content: [{ text: "warm" }] },
        ];

        expect(items.map(readMessageText).join()).toMatch(/city.*sunny.*warm/);
    });

    it("writes a message without one as JSON", () => {
        const message = { role: "assistant", content: null };

        expect(readMessageText(message)).toBe(JSON.stringify(message));
    });
});

describe("canStartAtMessage", () => {
    it("rejects only a tool result", () => {
        expect(canStartAtMessage({ role: "tool" })).toBe(false);
        expect(canStartAtMessage({ role: "user" })).toBe(true);
        expect(canStartAtMessage({})).toBe(true);
    });

    it("rejects a user message that holds a tool_result block", () => {
        const call = { role: "assistant", content: [{ type: "tool_use" }] };
        const result = { role: "user", content: [{ type: "tool_result" }] };
        const text = { role: "user", content: [{ type: "text" }] };

        expect(canStartAtMessage(call)).toBe(true);
        expect(canStartAtMessage(result)).toBe(false);
        expect(canStartAtMessage(text)).toBe(true);
    });

    it("rejects the item right after a reasoning item", () => {
        const items = [
            { type: "message" },
            { type: "reasoning" },
            { type: "function_call" },
            { type: "function_call_output" },
            { type: "reasoning" },
            { type: "message" },
        ];

        expect(
            items.map((item, index) => canStartAtMessage(item, index, items)),
        ).toEqual([true, true, false, false, true, false]);
    });

    it("rejects a call output item, and a call after another call", () => {
        const items = [
            { type: "function_call" },
            { type: "function_call" },
            { type: "function_call_output" },
            { type: "function_call_output" },
        ];

        expect(
            items.map((item, index) => canStartAtMessage(item, index, items)),
        ).toEqual([true, false, false, false]);
        expect(canStartAtMessage({ type: "custom_tool_call_output" })).toBe(
            false,
        );
    });

    it("rejects a call after a reasoning item and assistant messages", () => {
        const items = [
            { type: "reasoning" },
            { type: "message", role: "assistant" },
            { type: "function_call" },
            { type: "function_call_output" },
            { type: "message", role: "assistant" },
            { type: "function_call" },
        ];

        expect(
            items.map((item, index) => canStartAtMessage(item, index, items)),
        ).toEqual([true, false, false, false, true, true]);
    });

    it("rejects the response to an MCP approval request", () => {
        expect(canStartAtMessage({ type: "mcp_approval_response" })).toBe(
            false,
        );
    });

    it("rejects a function message and a Gemini function response", () => {
        const response = { name: "getWeather", response: { sky: "clear" } };

        expect(canStartAtMessage({ role: "function", content: "Sunny." })).toBe(
            false,
        );
        expect(
            canStartAtMessage({
                role: "user",
                parts: [{ functionResponse: response }],
            }),
        ).toBe(false);
        expect(
            canStartAtMessage({ role: "user", parts: [{ text: "Hello." }] }),
        ).toBe(true);
    });
});

/** The indexes of a history at which the default check lets a run start. */
function listStarts(history: readonly object[]): number[] {
    const canStart = createStartCheck(history);

    return [...history.keys()].filter((index) =>
        canStart(history[index]!, index, history),
    );
}

describe("createStartCheck with the item types of OpenAI's Responses API", () => {
    it.each([
        "message",
        "file_search_call",
        "computer_call",
        "web_search_call",
        "function_call",
        "tool_search_call",
        "additional_tools",
        "configuration_update",
        "reasoning",
        "reasoning_deadline",
        "current_time_reminder",
        "clock_call",
        "compaction",
        "image_generation_call",
        "code_interpreter_call",
        "local_shell_call",
        "shell_call",
        "apply_patch_call",
        "mcp_list_tools",
        "mcp_approval_request",
        "mcp_call",
        "custom_tool_call",
        "compaction_trigger",
        "item_reference",
        "program",
        "video_metadata_call",
        "video_read_call",
    ])("lets a run start at a %s item", (type) => {
        expect(listStarts([{ role: "user" }, { type }])).toEqual([0, 1]);
    });

    it.each([
        "computer_call_output",
        "function_call_output",
        "tool_search_output",
        "clock_call_output",
        "local_shell_call_output",
        "shell_call_output",
        "apply_patch_call_output",
        "mcp_approval_response",
        "custom_tool_call_output",
        "program_output",
        "video_metadata_call_output",
        "video_read_call_output",
    ])("does not let a run start at a %s item without an id", (type) => {
        expect(listStarts([{ role: "user" }, { type }])).toEqual([0]);
    });

    it.each([
        ["computer_call", "computer_call_output"],
        ["function_call", "function_call_output"],
        ["tool_search_call", "tool_search_output"],
        ["clock_call", "clock_call_output"],
        ["local_shell_call", "local_shell_call_output"],
        ["shell_call", "shell_call_output"],
        ["apply_patch_call", "apply_patch_call_output"],
        ["custom_tool_call", "custom_tool_call_output"],
        ["program", "program_output"],
        ["video_metadata_call", "video_metadata_call_output"],
        ["video_read_call", "video_read_call_output"],
    ])("keeps a %s with its %s", (call, answer) => {
        const history = [
            { role: "user" },
            { type: call, call_id: "c" },
            { role: "user" },
            { type: answer, call_id: "c" },
        ];

        expect(listStarts(history)).toEqual([0, 1]);
    });

    it.each(["mcp_approval_response", "mcp_call"])(
        "keeps an mcp_approval_request with the %s that names it",
        (type) => {
            const history = [
                { role: "user" },
                { type: "mcp_approval_request", id: "m" },
                { role: "user" },
                { type, approval_request_id: "m" },
            ];

            expect(listStarts(history)).toEqual([0, 1]);
        },
    );

    it("pairs a repeated call_id with the latest call", () => {
        const call = { type: "function_call", call_id: "c" };
        const output = { type: "function_call_output", call_id: "c" };
        const history = [call, output, { role: "user" }, call, output];

        expect(listStarts(history)).toEqual([0, 2, 3]);
    });

    it("does not join items that only repeat their own id", () => {
        const message = { type: "message", id: "placeholder" };

        expect(listStarts([message, message, message])).toEqual([0, 1, 2]);
    });
});

describe("createStartCheck with the blocks of Anthropic's Messages API", () => {
    it.each([
        "web_search_tool_result",
        "web_fetch_tool_result",
        "advisor_tool_result",
        "code_execution_tool_result",
        "bash_code_execution_tool_result",
        "text_editor_code_execution_tool_result",
        "tool_search_tool_result",
        "mcp_tool_result",
    ])("keeps a %s block with the call of an earlier message", (type) => {
        const history = [
            { role: "user", content: "q" },
            {
                role: "assistant",
                content: [{ type: "server_tool_use", id: "s" }],
            },
            { role: "assistant", content: "Searching." },
            { role: "assistant", content: [{ type, tool_use_id: "s" }] },
        ];

        expect(listStarts(history)).toEqual([0, 1]);
    });

    it("keeps a tool_result block with its tool_use block", () => {
        const history = [
            { role: "user", content: "q" },
            { role: "assistant", content: [{ type: "tool_use", id: "t" }] },
            { role: "user", content: "Wait." },
            {
                role: "user",
                content: [{ type: "tool_result", tool_use_id: "t" }],
            },
        ];

        expect(listStarts(history)).toEqual([0, 1]);
    });

    it("keeps a tool message with the tool_calls it answers", () => {
        const history = [
            { role: "user", content: "q" },
            { role: "assistant", content: null, tool_calls: [{ id: "t" }] },
            { role: "user", content: "Wait." },
            { role: "tool", tool_call_id: "t", content: "Sunny." },
        ];

        expect(listStarts(history)).toEqual([0, 1]);
    });
});

describe("createStartCheck with the other message shapes", () => {
    it.each([
        [
            "Bedrock toolUse and toolResult blocks",
            { role: "assistant", content: [{ toolUse: { toolUseId: "t" } }] },
            { role: "user", content: [{ toolResult: { toolUseId: "t" } }] },
        ],
        [
            "Gemini functionCall and functionResponse parts",
            { role: "model", parts: [{ functionCall: { id: "t" } }] },
            { role: "user", parts: [{ functionResponse: { id: "t" } }] },
        ],
        [
            "a toolCall part and the toolCallId of its tool message",
            { role: "assistant", content: [{ type: "toolCall", id: "t" }] },
            { role: "tool", toolCallId: "t", content: "Sunny." },
        ],
    ])("keeps %s together", (_, call, answer) => {
        const history = [
            { role: "user", content: "q" },
            call,
            { role: "user", content: "Wait." },
            answer,
        ];

        expect(listStarts(history)).toEqual([0, 1]);
    });

    it("does not let a run start at a Bedrock toolResult without an id", () => {
        expect(
            canStartAtMessage({ role: "user", content: [{ toolResult: {} }] }),
        ).toBe(false);
    });
});
