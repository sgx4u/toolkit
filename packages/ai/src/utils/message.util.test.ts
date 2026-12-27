import { describe, expect, it } from "vitest";
import {
    addProviderFields,
    createPartError,
    getCallKey,
    getParts,
    getToolCalls,
    isEmptyText,
    readArgumentsObject,
} from "./message.util.js";

describe("message utils", () => {
    it("reads content and calls", () => {
        expect(getParts("")).toEqual([]);
        expect(getParts("a")).toEqual([{ type: "text", text: "a" }]);
        expect(getToolCalls({ role: "user", content: "a" })).toEqual([]);
        expect(getCallKey("a", "b")).toBe("id:a");
        expect(getCallKey(undefined, "b")).toBe("name:b");
        expect(isEmptyText({ type: "text", text: "" })).toBe(true);
        expect(
            isEmptyText({ type: "text", text: "", thoughtSignature: "s" }),
        ).toBe(false);
    });

    it("adds the fields of one provider and keeps the base values", () => {
        expect(
            addProviderFields(
                { type: "x", image_url: { url: "u" } },
                {
                    providerFields: {
                        "openai-chat": { image_url: { detail: "low" }, a: 1 },
                        anthropic: { b: 2 },
                    },
                },
                "openai-chat",
            ),
        ).toEqual({
            type: "x",
            image_url: { url: "u", detail: "low" },
            a: 1,
        });
    });

    it("reads arguments as an object", () => {
        expect(readArgumentsObject("f", '{"a":1}')).toEqual({ a: 1 });
        expect(readArgumentsObject("f", "")).toEqual({});
        expect(readArgumentsObject("f", undefined)).toEqual({});
        expect(() => readArgumentsObject("f", "[1]")).toThrow(
            'f: arguments of a tool call must be an object, received "[1]"',
        );
        expect(() => readArgumentsObject("f", "{")).toThrow(RangeError);
    });

    it("names the part a converter cannot hold", () => {
        expect(
            createPartError(
                "f",
                { type: "provider", provider: "gemini", value: {} },
                "user",
            ).message,
        ).toContain("a gemini provider part in a user message");
    });
});
