import { describe, expect, it } from "vitest";
import { splitShellArguments } from "../split-shell-arguments/split-shell-arguments.js";
import { quoteShellArgument } from "./quote-shell-argument.js";

describe("quoteShellArgument", () => {
    it("leaves safe text unquoted and quotes the rest", () => {
        expect(quoteShellArgument("hello")).toBe("hello");
        expect(quoteShellArgument("hello world")).toBe("'hello world'");
        expect(quoteShellArgument("it's")).toBe(`'it'\\''s'`);
        expect(quoteShellArgument("")).toBe("''");
    });

    it("round-trips through splitShellArguments", () => {
        const samples = [
            "",
            "hello",
            "hello world",
            "it's",
            "a\\b",
            "$x",
            "|",
            "a'b'c",
            "  ",
            "tab\there",
        ];
        for (const sample of samples) {
            expect(splitShellArguments(quoteShellArgument(sample))).toEqual([
                sample,
            ]);
        }
    });
});
