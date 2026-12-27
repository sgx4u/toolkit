import { describe, expect, it } from "vitest";
import { assertTagNames, createTagScanner } from "./tag-scanner.util.js";

describe("createTagScanner", () => {
    it("holds a cut tag and reads it from the next piece", () => {
        const scanner = createTagScanner(["a"]);

        expect(scanner.push("x<")).toEqual([
            { type: "text", tag: undefined, text: "x" },
        ]);
        expect(scanner.push('a id="1"')).toEqual([]);
        expect(scanner.push(">y</a >z")).toEqual([
            { type: "open", tag: "a", raw: '<a id="1">' },
            { type: "text", tag: "a", text: "y" },
            { type: "close", tag: "a", raw: "</a >" },
            { type: "text", tag: undefined, text: "z" },
        ]);
    });

    it("gives what is held as text at the end", () => {
        const scanner = createTagScanner(["a"]);
        scanner.push("<a>y</");

        expect(scanner.end()).toEqual([{ type: "text", tag: "a", text: "</" }]);
    });

    it("rejects a name that is not a tag name", () => {
        expect(() => assertTagNames("f", ["a>"])).toThrow(
            'f: tags must hold tag names, received "a>"',
        );
    });
});
