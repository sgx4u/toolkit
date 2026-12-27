import { describe, expect, it } from "vitest";
import { toAnthropicMessages } from "../to-anthropic-messages/to-anthropic-messages.js";
import { toGeminiContents } from "../to-gemini-contents/to-gemini-contents.js";
import { toOpenAiMessages } from "../to-openai-messages/to-openai-messages.js";
import { createMcpToolResultMessage } from "./create-mcp-tool-result-message.js";
import type { McpToolResultType } from "./create-mcp-tool-result-message.type.js";

const toolCall = { id: "c1", name: "shot" };
const base = { role: "tool", toolCallId: "c1", name: "shot" };

/** The message for a result of the call above. */
function read(result: McpToolResultType) {
    return createMcpToolResultMessage({ toolCall, result });
}

describe("createMcpToolResultMessage", () => {
    it("writes one text as a string", () => {
        expect(read({ content: [{ type: "text", text: "18 °C" }] })).toEqual({
            ...base,
            content: "18 °C",
        });
    });

    it("keeps images, audio and several texts as parts", () => {
        expect(
            read({
                content: [
                    { type: "text", text: "স্ক্রিন" },
                    { type: "image", data: "aGk=", mimeType: "image/png" },
                    { type: "audio", data: "aGk=", mimeType: "audio/wav" },
                ],
            }).content,
        ).toEqual([
            { type: "text", text: "স্ক্রিন" },
            { type: "image", data: "aGk=", mediaType: "image/png" },
            { type: "file", data: "aGk=", mediaType: "audio/wav" },
        ]);
    });

    it("reads embedded resources", () => {
        const uri = "file:///a";

        expect(
            read({
                content: [
                    { type: "resource", resource: { uri, text: "fn main" } },
                    {
                        type: "resource",
                        resource: { uri, blob: "aGk=", mimeType: "image/jpeg" },
                    },
                    {
                        type: "resource",
                        resource: {
                            uri,
                            blob: "aGk=",
                            mimeType: "application/pdf",
                        },
                    },
                    { type: "resource", resource: { uri, blob: "" } },
                ],
            }).content,
        ).toEqual([
            { type: "text", text: "fn main" },
            { type: "image", data: "aGk=", mediaType: "image/jpeg" },
            { type: "file", data: "aGk=", mediaType: "application/pdf" },
            {
                type: "file",
                data: "",
                mediaType: "application/octet-stream",
            },
        ]);
    });

    it("writes a resource link as its name and URI", () => {
        expect(
            read({
                content: [
                    {
                        type: "resource_link",
                        name: "main.rs",
                        uri: "file:///src/main.rs",
                        description: "Entry point",
                        mimeType: "text/x-rust",
                    },
                ],
            }).content,
        ).toBe("main.rs: file:///src/main.rs");
    });

    it("reads structuredContent only when there is no block", () => {
        const structuredContent = { degrees: 18 };

        expect(read({ content: [], structuredContent }).content).toBe(
            '{"degrees":18}',
        );
        expect(read({ structuredContent: [1] }).content).toBe("[1]");
        expect(read({ content: [], structuredContent: null }).content).toBe(
            "null",
        );
        expect(
            read({
                content: [{ type: "text", text: "18" }],
                structuredContent,
            }).content,
        ).toBe("18");
    });

    it("gives an empty string for an empty result", () => {
        expect(read({ content: [] })).toEqual({ ...base, content: "" });
        expect(read({}).content).toBe("");
    });

    it("marks only a failed call", () => {
        const content = [{ type: "text", text: "no such city" }];

        expect(read({ content, isError: true }).isError).toBe(true);
        expect(read({ content, isError: false })).not.toHaveProperty("isError");
    });

    it("reads a complete result and leaves out metadata", () => {
        expect(
            read({
                resultType: "complete",
                _meta: { server: "x" },
                content: [
                    {
                        type: "text",
                        text: "ok",
                        annotations: { priority: 1 },
                        _meta: {},
                    },
                ],
            }),
        ).toEqual({ ...base, content: "ok" });
    });

    it("throws for a call that is not finished", () => {
        expect(() => read({ resultType: "input_required" })).toThrow(
            new RangeError(
                'createMcpToolResultMessage: result.resultType must be "complete", received "input_required"',
            ),
        );
    });

    it("throws for an unknown block", () => {
        expect(() =>
            read({ content: [{ type: "video", data: "aGk=" }] }),
        ).toThrow(
            new RangeError(
                'createMcpToolResultMessage: result.content[0].type must be text, image, audio, resource_link or resource, received "video"',
            ),
        );
    });

    it.each([
        [{ type: "text" }, "text"],
        [{ type: "image", data: "aGk=" }, "mimeType"],
        [{ type: "audio", mimeType: "audio/wav" }, "data"],
        [{ type: "resource_link", uri: "a:b" }, "name"],
        [{ type: "resource_link", name: "a" }, "uri"],
        [{ type: "resource" }, "resource"],
        [{ type: "resource", resource: { uri: "a:b" } }, "resource.blob"],
    ])("throws for the incomplete block %j", (block, field) => {
        expect(() => read({ content: [block] })).toThrow(
            `createMcpToolResultMessage: result.content[0].${field} must be`,
        );
    });

    it("throws for a result that is not one", () => {
        expect(() => read("ok" as unknown as McpToolResultType)).toThrow(
            RangeError,
        );
        expect(() =>
            read({ content: "ok" } as unknown as McpToolResultType),
        ).toThrow("createMcpToolResultMessage: result.content must be a list");
    });

    it("gives what each converter takes, as documented", () => {
        const message = read({
            content: [{ type: "image", data: "aGk=", mimeType: "image/png" }],
        });

        expect(() => toOpenAiMessages([message])).toThrow(RangeError);
        expect(() => toAnthropicMessages([message])).not.toThrow();
        expect(() => toGeminiContents([message])).not.toThrow();
    });
});
