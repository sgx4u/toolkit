import { describe, expect, it } from "vitest";
import { iterateLines } from "./iterate-lines.js";

async function read(
    chunks: AsyncIterable<string> | Iterable<string>,
): Promise<string[]> {
    const lines: string[] = [];
    for await (const line of iterateLines(chunks)) lines.push(line);

    return lines;
}

describe("iterateLines", () => {
    it.each([
        [[], []],
        [[""], []],
        [["a"], ["a"]],
        [["a\n"], ["a"]],
        [["a\n\nb"], ["a", "", "b"]],
        [["a\r\nb\rc\nd"], ["a", "b", "c", "d"]],
        [
            ["a\r", "", "\nb"],
            ["a", "b"],
        ],
        [
            ["a\r", "b"],
            ["a", "b"],
        ],
        [
            ["a\r", "\n\n"],
            ["a", ""],
        ],
        [
            ["he", "llo\nwor", "ld"],
            ["hello", "world"],
        ],
    ])("reads %j", async (chunks, expected) => {
        await expect(read(chunks)).resolves.toEqual(expected);
    });

    it("reads an async source and gives each line before the next chunk", async () => {
        const events: string[] = [];
        async function* source(): AsyncGenerator<string> {
            events.push("first");
            yield "a\r";
            events.push("second");
            yield "\nb";
        }
        for await (const line of iterateLines(source()))
            events.push(`> ${line}`);

        expect(events).toEqual(["first", "> a", "second", "> b"]);
    });

    it("passes on an error and closes the source on an early exit", async () => {
        let closedCount = 0;
        async function* source(): AsyncGenerator<string> {
            try {
                yield "a\nb\n";
                throw new Error("broken");
            } finally {
                closedCount += 1;
            }
        }
        await expect(read(source())).rejects.toThrow("broken");
        for await (const line of iterateLines(source())) {
            expect(line).toBe("a");
            break;
        }

        expect(closedCount).toBe(2);
    });

    it("keeps the empty line of a first chunk that starts with a line end", async () => {
        const lines: string[] = [];
        for await (const line of iterateLines(["\na"])) lines.push(line);

        expect(lines).toEqual(["", "a"]);
    });
});
