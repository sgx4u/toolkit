import { describe, expect, it } from "vitest";
import { toAnthropicMessages } from "../to-anthropic-messages/to-anthropic-messages.js";
import { toGeminiContents } from "../to-gemini-contents/to-gemini-contents.js";
import { toOpenAiMessages } from "../to-openai-messages/to-openai-messages.js";
import type { PromptMessageType } from "../types/prompt-message.type.js";

const roles = ["system", "user", "assistant", "tool"] as const;
const cells = roles.flatMap((role) =>
    ["string", "list"].flatMap((kind) =>
        [false, true].map((isMerged) => ({ role, kind, isMerged })),
    ),
);

/** A message of the role, with a field for every provider when marked. */
function create(
    role: (typeof roles)[number],
    kind: string,
    isMarked: boolean,
): PromptMessageType {
    const content =
        kind === "string"
            ? "one"
            : [
                  { type: "text", text: "one" },
                  { type: "text", text: "two" },
              ];
    const fields = { extra: "x" };

    return {
        role,
        content,
        ...(role === "tool" ? { toolCallId: "c1", name: "add" } : {}),
        ...(isMarked
            ? {
                  providerFields: {
                      "openai-chat": fields,
                      anthropic: fields,
                      gemini: fields,
                  },
              }
            : {}),
    } as PromptMessageType;
}

/** The paths of every object that holds `extra`. */
function findFields(value: unknown, path: string[] = []): string[] {
    if (typeof value !== "object" || value === null) return [];

    return Object.entries(value).flatMap(([key, inner]) =>
        key === "extra" ? [path.join(".")] : findFields(inner, [...path, key]),
    );
}

describe("provider fields of a message", () => {
    it.each(cells)(
        "$role, $kind content, merged: $isMerged",
        ({ role, kind, isMerged }) => {
            const messages = [
                ...(isMerged ? [create(role, "string", false)] : []),
                create(role, kind, true),
            ];
            const before = isMerged ? 1 : 0;
            // A tool message is one block; its content is inside it.
            const last =
                role === "tool" ? before : before + (kind === "list" ? 1 : 0);
            const [anthropic, gemini] =
                role === "system"
                    ? [`system.${last}`, `systemInstruction.parts.${last}`]
                    : [
                          `messages.0.content.${last}`,
                          `contents.0.parts.${last}`,
                      ];

            expect(findFields(toAnthropicMessages(messages))).toEqual([
                anthropic,
            ]);
            expect(findFields(toGeminiContents(messages))).toEqual([gemini]);
            expect(findFields(toOpenAiMessages(messages))).toEqual([
                String(before),
            ]);
        },
    );

    it("keeps cache_control off a thinking block", () => {
        const { messages } = toAnthropicMessages([
            {
                role: "assistant",
                content: [
                    { type: "text", text: "a" },
                    {
                        type: "reasoning",
                        provider: "anthropic",
                        text: "t",
                        signature: "s",
                    },
                ],
                providerFields: { anthropic: { cache_control: {} } },
            },
        ]);

        expect(messages[0]!.content).toEqual([
            { type: "text", text: "a", cache_control: {} },
            { type: "thinking", thinking: "t", signature: "s" },
        ]);
    });
});
