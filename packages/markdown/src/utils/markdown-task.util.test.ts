import { describe, expect, it } from "vitest";
import { readTaskBox } from "./markdown-task.util.js";

describe("readTaskBox", () => {
    it("reads a box after a list marker", () => {
        const next = { row: 1, column: 3, text: "b" };

        expect(
            readTaskBox(
                [{ row: 0, column: 3, text: "[ ] a  " }, next],
                ["1. [ ] a  ", "   b"],
            ),
        ).toEqual({
            isDone: false,
            segments: [{ row: 0, column: 7, text: "a  " }, next],
        });
        expect(
            readTaskBox(
                [{ row: 0, column: 3, text: "[x]" }, next],
                ["1. [x]", "   b"],
            ),
        ).toEqual({ isDone: true, segments: [next] });
    });

    it.each([
        [{ row: 0, column: 2, text: "[x]" }, "- [x]"],
        [{ row: 0, column: 4, text: "[x] a" }, "- > [x] a"],
        [{ row: 0, column: 2, text: "a [x] b" }, "- a [x] b"],
    ])("finds none in %j", (segment, line) => {
        expect(readTaskBox([segment], [line])).toBeUndefined();
    });

    it("finds none in no lines", () => {
        expect(readTaskBox([], [])).toBeUndefined();
    });
});
