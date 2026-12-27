import { describe, expect, it } from "vitest";
import { closePartialMarkdown } from "./close-partial-markdown.js";

describe("closePartialMarkdown tags", () => {
    it.each(['Hi <span title="a > *b">c</span>', "a <!-- *b --> c"])(
        "leaves the marks in %j",
        (text) => {
            expect(closePartialMarkdown(text)).toBe(text);
        },
    );
});

describe("closePartialMarkdown math", () => {
    it.each([
        "The optimum is $x^*$ here.",
        "Let \\(x^*\\) be it.",
        "\\[ A_{*j} + [0, 1) \\] end",
        "$$\nA_{*j}\n$$",
        "$x^{**}$ is it",
        "**$AAPL** and $MSFT",
        "**$5** or **$6**, *10$*",
        "**$a**/$ b",
        "**$a**/$, b",
    ])("leaves the finished %j", (text) => {
        expect(closePartialMarkdown(text)).toBe(text);
    });

    it.each(["$$\nA_{*j}", "Let \\(f(x)^*", "\\[ a \\\\[2pt] b^*"])(
        "adds nothing to the math that is still open in %j",
        (text) => {
            expect(closePartialMarkdown(text)).toBe(text);
        },
    );

    it.each([
        ["**Let \\(x_a", "**Let \\(x_a**"],
        ["**Best $x^*$ is", "**Best $x^*$ is**"],
        ["It is $5 for **bol", "It is $5 for **bol**"],
        ["$5 to $6 is **bol", "$5 to $6 is **bol**"],
        ["\\$5 **bol", "\\$5 **bol**"],
        ["\\[ ] a **bol", "\\[ ] a **bol**"],
        ["\\(a `b` **bol", "\\(a `b` **bol**"],
        ["\\\\(a **bol", "\\\\(a **bol**"],
    ])("closes %j as %j", (text, expected) => {
        expect(closePartialMarkdown(text)).toBe(expected);
    });
});
