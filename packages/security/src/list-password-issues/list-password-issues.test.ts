import { describe, expect, it } from "vitest";
import { isStrongPassword } from "../is-strong-password/is-strong-password.js";
import { listPasswordIssues } from "./list-password-issues.js";

describe("listPasswordIssues", () => {
    it("matches every documented example", () => {
        expect(listPasswordIssues("Abcdef1!")).toEqual([]);
        expect(listPasswordIssues("abcdef")).toEqual([
            "minimum-length",
            "uppercase",
            "number",
            "symbol",
        ]);
        expect(
            listPasswordIssues({
                text: "abcdefgh",
                requireUppercase: false,
                requireNumber: false,
                requireSymbol: false,
            }),
        ).toEqual([]);
    });

    it.each([
        [4, []],
        [5, ["minimum-length"]],
    ])(
        "counts code points against a minimum of %i",
        (minimumLength, issues) => {
            expect(
                listPasswordIssues({
                    text: "\u{1f600}".repeat(4),
                    minimumLength,
                    requireLowercase: false,
                    requireUppercase: false,
                    requireNumber: false,
                    requireSymbol: false,
                }),
            ).toEqual(issues);
        },
    );

    it("lists every rule in a fixed order", () => {
        expect(listPasswordIssues("")).toEqual([
            "minimum-length",
            "lowercase",
            "uppercase",
            "number",
            "symbol",
        ]);
    });

    it("agrees with isStrongPassword on the same arguments", () => {
        const samples = ["Abcdef1!", "abcdef", "ABCDEFG1!", "Password1!", ""];
        for (const text of samples) {
            expect(isStrongPassword(text)).toBe(
                listPasswordIssues(text).length === 0,
            );
        }
    });

    it("returns a separate array and does not change frozen input", () => {
        const first = listPasswordIssues("abcdef");
        const second = listPasswordIssues("abcdef");
        expect(first).toEqual(second);
        expect(first).not.toBe(second);

        const input = Object.freeze({ text: "Abcdef1!", minimumLength: 8 });
        expect(listPasswordIssues(input)).toEqual([]);
        expect(input).toEqual({ text: "Abcdef1!", minimumLength: 8 });
    });
});
