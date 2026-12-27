import { describe, expect, it } from "vitest";
import { createToolResultMessage } from "./create-tool-result-message.js";

const toolCall = { id: "c1", name: "add" };

describe("createToolResultMessage", () => {
    it("writes text, objects and nothing", () => {
        expect(createToolResultMessage({ toolCall, result: "ok" })).toEqual({
            role: "tool",
            toolCallId: "c1",
            name: "add",
            content: "ok",
        });
        expect(
            createToolResultMessage({ toolCall, result: { sum: 3 } }).content,
        ).toBe('{"sum":3}');
        expect(
            createToolResultMessage({ toolCall, result: undefined }).content,
        ).toBe("");
        expect(
            createToolResultMessage({ toolCall, result: null }).content,
        ).toBe("null");
    });

    it("marks an error", () => {
        expect(
            createToolResultMessage({
                toolCall: { id: undefined, name: "add" },
                result: new RangeError("too big"),
            }),
        ).toEqual({
            role: "tool",
            toolCallId: undefined,
            name: "add",
            content: "RangeError: too big",
            isError: true,
        });
    });

    it("throws for a value JSON cannot hold", () => {
        expect(() => createToolResultMessage({ toolCall, result: 1n })).toThrow(
            TypeError,
        );
    });
});
