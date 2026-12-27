import { describe, expect, it } from "vitest";
import { parseObjectPath } from "./parse-object-path.js";

describe("parseObjectPath", () => {
    it.each([
        ["a.b[0].c", ["a", "b", 0, "c"]],
        ["a.b.0.c", ["a", "b", "0", "c"]],
        ["[1][2]", [1, 2]],
        ["a..01.-1", ["a", "01", "-1"]],
        ["a[b][01]", ["a", "b", 1]],
        ["[".repeat(100_000), []],
        ["", []],
    ])("parses %j", (path, segments) => {
        expect(parseObjectPath(path)).toEqual(segments);
    });

    it("copies a list of segments", () => {
        const segments = Object.freeze(["a.b", 0]);

        expect(parseObjectPath(segments)).toEqual(["a.b", 0]);
        expect(parseObjectPath(segments)).not.toBe(segments);
    });
});
