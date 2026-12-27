import { describe, expect, it } from "vitest";
import { stripReasoningBlocks } from "./strip-reasoning-blocks.js";

describe("stripReasoningBlocks", () => {
    it("removes closed, unclosed and headless blocks", () => {
        expect(
            stripReasoningBlocks({
                text: "<think>a</think>\n4<reasoning>b</reasoning>!",
            }),
        ).toBe("4<reasoning>b</reasoning>!");
        expect(stripReasoningBlocks({ text: "4 <thinking>a" })).toBe("4 ");
        expect(stripReasoningBlocks({ text: "a\n</think>\n\n4" })).toBe("4");
    });

    it.each([
        "Set <reasoning_effort> to high.</think>The answer is 4.",
        "Edit <think_config> first.</think>The answer is 4.",
        "What does <thinking> do?</think>The answer is 4.",
    ])("counts only an opening tag of the same name: %s", (text) => {
        expect(stripReasoningBlocks({ text })).toBe("The answer is 4.");
    });

    it("leaves other text as it is", () => {
        expect(stripReasoningBlocks({ text: "  <b>4</b> " })).toBe(
            "  <b>4</b> ",
        );
        expect(stripReasoningBlocks({ text: "<x>1</x>2", tags: ["x"] })).toBe(
            "2",
        );
    });

    it("throws for a bad tag name", () => {
        expect(() => stripReasoningBlocks({ text: "", tags: ["<"] })).toThrow(
            RangeError,
        );
    });
});

describe("stripReasoningBlocks on reply shapes", () => {
    it.each([
        // Formats of reasoning models.
        ["<think>\nLet me add.\n</think>\n\n4", "4"],
        ["<think>\n\n</think>\n\n4", "4"],
        ["Let me add.\n</think>\n\n4", "4"],
        ["<thinking>\nplan\n</thinking>\n\n4", "4"],
        ["<reasoning>plan</reasoning>4", "4"],
        ['<think type="deep">a</think>4', "4"],
        ["\n  <think>a</think>4", "4"],
        ["<think>a</think>\n<think>b</think>\n4", "4"],
        ["<think>a</think><reasoning>b</reasoning>4", "4"],
        ["Sure. <think>a</think>4", "Sure. 4"],
        ["a</think>\n<reasoning>b</reasoning>\n4", "4"],
        // Tag names mentioned in reasoning.
        [
            "<think>Should I close with </thinking>? Secret.</think>Answer",
            "Answer",
        ],
        ["<reasoning>mention </think> here</reasoning>ok", "ok"],
        ["<think>Open <thinking> first.</think>4", "4"],
        ["<think>Open <think> first.</think>4", "4"],
        ["<think>Write `</think>` last. Secret.</think>4", "4"],
        ["<think>a <reasoning>b</reasoning> c</think>4", "4"],
        ["Should I use <thinking> here?</think>4", "4"],
        ["I close with `</think>` next.</think>4", "4"],
        ["Draft:\n```\n</think>\n```\nDone.</think>4", "4"],
        ["<think>Draft:\n```\ncode\n</think>4", "4"],
        // Tag names mentioned in answers.
        [
            "<think>x</think>End with </reasoning>. Done.",
            "End with </reasoning>. Done.",
        ],
        [
            "Sure. <think>x</think> End </reasoning>.",
            "Sure.  End </reasoning>.",
        ],
        ["<think>a</think>Use the <think> tag.", "Use the <think> tag."],
        [
            "<think>a</think>Use <think> and </think> tags.",
            "Use <think> and </think> tags.",
        ],
        [
            "<think>a</think>4<reasoning>b</reasoning>",
            "4<reasoning>b</reasoning>",
        ],
        [
            "r</think>\nThe <think> tag ends with </think>.",
            "The <think> tag ends with </think>.",
        ],
        ["Close it with `</think>`.", "Close it with `</think>`."],
        ["Use `<think>` to start.", "Use `<think>` to start."],
        [
            "<think>a</think>```\n<think>b</think>\n```",
            "```\n<think>b</think>\n```",
        ],
        [
            "Example:\n```xml\n<think>\n</think>\n```\n",
            "Example:\n```xml\n<think>\n</think>\n```\n",
        ],
        ["Example:\n```\n</think>\n```", "Example:\n```\n</think>\n```"],
        // Unclosed blocks.
        ["<think>a", ""],
        ["<reasoning>mention </think> here", ""],
        ["<think>Close with </thinking>? Secret", ""],
        ["4 <thinking>a", "4 "],
        ["<think>a</think>\n<think>b", ""],
        ["Sure. <think>a</think> <think>b", "Sure.  "],
        ["<think>a</think>4 <think>b", "4 <think>b"],
    ])("reads %j", (text, answer) => {
        expect(stripReasoningBlocks({ text })).toBe(answer);
    });
});

describe("stripReasoningBlocks and code blocks", () => {
    it.each(["icon \uE000 ok", "\uE000 <b>"])("keeps %j", (text) => {
        expect(stripReasoningBlocks({ text })).toBe(text);
    });

    it("keeps a private-use character behind a removed block", () => {
        expect(stripReasoningBlocks({ text: "<think>a</think>\uE000 4" })).toBe(
            "\uE000 4",
        );
    });

    it.each([
        "~~~xml\n<think>\nplan\n</think>\n~~~\nDone.",
        "- ```xml\n  <think>plan</think>\n  ```\nDone.",
        "1. Do:\n\n    ```xml\n    </think>\n    ```\nDone.",
        "> ```\n> <think>plan</think>\n> ```\nDone.",
        "> ```\n> <think>plan</think>\n\nDone.",
        "````md\n```\n<think>a</think>\n```\n````\nDone.",
        "```\r\n</think>\r\n```\r\nDone.",
        "Write:\n\n    <think>plan</think>\n\nDone.",
        "-     </think>\nDone.",
        "```xml\n<think>\nplan",
    ])("reads no tag in the code of %j", (text) => {
        expect(stripReasoningBlocks({ text })).toBe(text);
    });

    it.each([
        ["Draft:\n```py\nx = 1\n</think>\n\n4", "4"],
        ["Some text\n    </think>4", "4"],
        ["> quoted\nlazy\n    </think>4", "4"],
        ["- item\n\n    </think>4", "4"],
        ["``` a`b\n</think>4", "4"],
        ["# Plan\n<think>a</think>4", "# Plan\n4"],
    ])("reads the tag outside code in %j", (text, answer) => {
        expect(stripReasoningBlocks({ text })).toBe(answer);
    });

    it("finishes deeply nested lists quickly", () => {
        const text = `${"- ".repeat(100_000)}a\n${"\n".repeat(100_000)}</think>`;
        const started = Date.now();
        stripReasoningBlocks({ text });
        expect(Date.now() - started).toBeLessThan(5000);
    });
});

describe("stripReasoningBlocks with a fence the answer closes", () => {
    it("reads the closing tag between them as code", () => {
        const text = "Try:\n```\nfoo\n</think>\n```js\ncode\n```\nDone.";

        expect(stripReasoningBlocks({ text })).toBe(text);
    });
});
