import { describe, expect, it } from "vitest";
import { redactText } from "../redact-text/redact-text.js";
import { restoreText } from "./restore-text.js";

describe("restoreText", () => {
    it("round trips more than ten values", () => {
        const text = Array.from(
            { length: 12 },
            (_, index) => `user${index}@example.com`,
        ).join(" ");
        const redacted = redactText(text);
        expect(redacted.text).toContain("[EMAIL_10]");
        expect(restoreText(redacted)).toBe(text);
    });

    it("reads the text once and keeps unknown brackets", () => {
        const vault = Object.freeze({
            "[A_1]": "[B_1] $&",
            "[B_1]": "no",
        });
        expect(restoreText({ text: "[A_1] [C_1] [[A_1]", vault })).toBe(
            "[B_1] $& [C_1] [[B_1] $&",
        );
        expect(restoreText({ text: "[constructor]", vault })).toBe(
            "[constructor]",
        );
    });
});
