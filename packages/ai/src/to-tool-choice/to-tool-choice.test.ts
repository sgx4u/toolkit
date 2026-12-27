import { describe, expect, it } from "vitest";
import { toToolChoice } from "./to-tool-choice.js";
import type { LlmProviderType } from "../types/llm-provider.type.js";
import type { ToToolChoiceArgumentsType } from "./to-tool-choice.type.js";

type ChoiceType = ToToolChoiceArgumentsType<LlmProviderType>["choice"];

const fields = (
    provider: LlmProviderType,
    choice: ChoiceType,
    isParallelAllowed?: boolean,
) =>
    toToolChoice({
        provider,
        choice,
        ...(isParallelAllowed !== undefined && { isParallelAllowed }),
    });

const gemini = (mode: string, names?: string[]) => ({
    toolConfig: {
        functionCallingConfig: {
            mode,
            ...(names && { allowedFunctionNames: names }),
        },
    },
});

describe("toToolChoice", () => {
    it.each<[LlmProviderType, ChoiceType, object]>([
        ["openai", "auto", { tool_choice: "auto" }],
        ["openai", "none", { tool_choice: "none" }],
        ["openai", "required", { tool_choice: "required" }],
        [
            "openai",
            { name: "f" },
            { tool_choice: { type: "function", name: "f" } },
        ],
        ["openai-chat", "required", { tool_choice: "required" }],
        [
            "openai-chat",
            { name: "f" },
            { tool_choice: { type: "function", function: { name: "f" } } },
        ],
        ["anthropic", "auto", { tool_choice: { type: "auto" } }],
        ["anthropic", "none", { tool_choice: { type: "none" } }],
        ["anthropic", "required", { tool_choice: { type: "any" } }],
        [
            "anthropic",
            { name: "f" },
            { tool_choice: { type: "tool", name: "f" } },
        ],
        ["gemini", "auto", gemini("AUTO")],
        ["gemini", "none", gemini("NONE")],
        ["gemini", "required", gemini("ANY")],
        ["gemini", { name: "f" }, gemini("ANY", ["f"])],
    ])("writes for %s the choice %j", (provider, choice, expected) => {
        expect(fields(provider, choice)).toEqual({
            fields: expected,
            warnings: [],
        });
    });

    it.each(["openai", "openai-chat"] as const)(
        "sends the parallel setting to %s",
        (provider) => {
            expect(fields(provider, "none", false).fields).toEqual({
                tool_choice: "none",
                parallel_tool_calls: false,
            });
            expect(fields(provider, "auto", true).fields).toMatchObject({
                parallel_tool_calls: true,
            });
        },
    );

    it("inverts the parallel setting for Anthropic, not with none", () => {
        expect(fields("anthropic", "auto", false).fields).toEqual({
            tool_choice: { type: "auto", disable_parallel_tool_use: true },
        });
        expect(fields("anthropic", { name: "f" }, true).fields).toEqual({
            tool_choice: {
                type: "tool",
                name: "f",
                disable_parallel_tool_use: false,
            },
        });
        expect(fields("anthropic", "none", false).fields).toEqual({
            tool_choice: { type: "none" },
        });
    });

    it("warns when Gemini cannot stop parallel calls", () => {
        expect(fields("gemini", "required", false)).toMatchObject({
            fields: gemini("ANY"),
            warnings: [{ keyword: "isParallelAllowed", action: "dropped" }],
        });
        expect(fields("gemini", "auto", true).warnings).toEqual([]);
        expect(fields("gemini", "none", false).warnings).toEqual([]);
    });
});
