import { describe, expect, it } from "vitest";
import { createFakeTerminal, keys } from "../utils/fake-terminal.util.js";
import { promptText } from "./prompt-text.js";

/** Asks a question, types `chunks` and gives the result and the screen. */
async function ask(
    chunks: string[],
    options: Partial<Parameters<typeof promptText>[0]> = {},
    size: { columns?: number; rows?: number } = {},
) {
    const terminal = createFakeTerminal(size);
    const answer = promptText({
        question: "Name",
        ...terminal.options,
        ...options,
    });
    await terminal.press(...chunks);
    const result = await answer;

    return { result, screen: await terminal.screen(), terminal };
}

/** A successful result. */
const value = (text: string) => ({ success: true, value: text });

describe("promptText", () => {
    it("takes the default on an empty Enter and shows it", async () => {
        const terminal = createFakeTerminal();
        const answer = promptText({
            question: "Project name",
            defaultValue: "my-app",
            ...terminal.options,
        });

        await expect(terminal.screen()).resolves.toEqual([
            "? Project name (my-app)",
            ">",
        ]);
        await terminal.press(keys.enter);

        await expect(answer).resolves.toEqual(value("my-app"));
        await expect(terminal.screen()).resolves.toEqual([
            "√ Project name: my-app",
        ]);
        await expect(terminal.cursor()).resolves.toEqual({
            row: 1,
            column: 0,
        });
    });

    it("gives an empty text without a default", async () => {
        const { result } = await ask([keys.enter]);

        expect(result).toEqual(value(""));
    });

    it.each(["あ", "e\u0301", "👨‍👩‍👧‍👦", "  spaced  ", "ß İ"])(
        "gives %j as typed",
        async (text) => {
            const { result } = await ask([text, keys.enter]);

            expect(result).toEqual(value(text));
        },
    );

    it.each([
        ["a line feed as Enter", ["ab\n"], "ab"],
        ["later keys of the chunk", ["ab\rcd"], "ab"],
    ])("handles %s", async (_name, chunks, expected) => {
        const { result } = await ask(chunks);

        expect(result).toEqual(value(expected));
    });

    it.each([
        ["Left and insert", ["ac", keys.left, "b"], "abc"],
        ["Right", ["ac", keys.left, keys.left, keys.right, "b"], "abc"],
        ["Home and End", ["b", keys.home, "a", keys.end, "c"], "abc"],
        ["Backspace", ["abx", keys.backspace, "c"], "abc"],
        ["Delete", ["axbc", keys.home, keys.right, keys.delete], "abc"],
        ["Ctrl+U", ["xyabc", keys.left, keys.left, keys.controlU], "bc"],
        ["a whole grapheme", ["a👨‍👩‍👧‍👦", keys.backspace], "a"],
        ["a combining mark", ["e\u0301x", keys.home, keys.delete], "x"],
        ["moves past the ends", [keys.left, keys.delete, keys.right, "a"], "a"],
        ["a tab", ["a\tb"], "a b"],
        ["control characters", ["a\u0001\u001Bxb"], "ab"],
        ["Ctrl+D with text", ["a", keys.controlD, "b"], "ab"],
    ])("edits with %s", async (_name, chunks, expected) => {
        const { result } = await ask([...chunks, keys.enter]);

        expect(result).toEqual(value(expected));
    });

    it("keeps one row and scrolls around the cursor", async () => {
        const terminal = createFakeTerminal({ columns: 12 });
        const answer = promptText({ question: "Q", ...terminal.options });
        await terminal.press("abcdefghijklmnop");

        await expect(terminal.screen()).resolves.toEqual([
            "? Q",
            "> hijklmnop",
        ]);
        await expect(terminal.cursor()).resolves.toEqual({
            row: 1,
            column: 11,
        });
        await terminal.press(keys.home);

        await expect(terminal.screen()).resolves.toEqual([
            "? Q",
            "> abcdefghi",
        ]);
        await expect(terminal.cursor()).resolves.toEqual({ row: 1, column: 2 });
        await terminal.press(keys.enter);
        await answer;

        await expect(terminal.screen()).resolves.toEqual(["√ Q: abc..."]);
    });

    it("counts wide characters in columns", async () => {
        const terminal = createFakeTerminal({ columns: 10 });
        const answer = promptText({ question: "Q", ...terminal.options });
        await terminal.press("あいうえお");

        await expect(terminal.screen()).resolves.toEqual(["? Q", "> うえお"]);
        await expect(terminal.cursor()).resolves.toEqual({ row: 1, column: 8 });
        await terminal.press(keys.enter);
        await answer;
    });

    it.each([1, 2, 3, 10, 80])(
        "stays inside a window of %i columns",
        async (columns) => {
            const { result, terminal } = await ask(
                ["abc あ", keys.left, keys.enter],
                { question: "A rather long question about あ names" },
                { columns, rows: 5 },
            );

            expect(result).toEqual(value("abc あ"));
            expect(terminal.written.join("")).not.toContain("\u001B[?25l");
        },
    );

    it("wraps the question and drops its first rows when short", async () => {
        const terminal = createFakeTerminal({ columns: 12, rows: 4 });
        const answer = promptText({
            question: "one two three four five six seven eight",
            ...terminal.options,
        });

        await expect(terminal.screen()).resolves.toEqual([
            "  six seven",
            "  eight",
            ">",
        ]);
        await terminal.press(keys.enter);
        await answer;
    });

    it("redraws after the window became narrower", async () => {
        const terminal = createFakeTerminal({ columns: 30 });
        const answer = promptText({
            question: "A question of some length",
            ...terminal.options,
        });
        await terminal.press("typed");
        await terminal.resize(12);
        await terminal.press("!", keys.enter);

        await expect(answer).resolves.toEqual(value("typed!"));
        await expect(terminal.screen()).resolves.toEqual([
            "√ A",
            "  question",
            "  of some",
            "  length:",
            "  typed!",
        ]);
    });

    it("shows the error of validate and keeps the text", async () => {
        const terminal = createFakeTerminal();
        const answer = promptText({
            question: "Name",
            validate: (text) => (text.length < 3 ? "Too short" : undefined),
            ...terminal.options,
        });
        await terminal.press("ab", keys.enter);

        await expect(terminal.screen()).resolves.toEqual([
            "? Name",
            "> ab",
            "Too short",
        ]);
        await terminal.press("c");
        await expect(terminal.screen()).resolves.toEqual(["? Name", "> abc"]);
        await terminal.press(keys.enter);

        await expect(answer).resolves.toEqual(value("abc"));
    });

    it("validates the default and words an empty error", async () => {
        const terminal = createFakeTerminal();
        const seen: string[] = [];
        const answer = promptText({
            question: "Name",
            defaultValue: "d",
            validate: (text) => {
                seen.push(text);
                return seen.length === 1 ? "" : undefined;
            },
            ...terminal.options,
        });
        await terminal.press(keys.enter);

        await expect(terminal.screen()).resolves.toContain(
            "This answer is not valid",
        );
        await terminal.press(keys.enter);
        await expect(answer).resolves.toEqual(value("d"));
        expect(seen).toEqual(["d", "d"]);
    });

    it("waits for an async validate and drops keys meanwhile", async () => {
        const terminal = createFakeTerminal();
        const checks: ((message: string | undefined) => void)[] = [];
        const answer = promptText({
            question: "Name",
            validate: () => new Promise((resolve) => checks.push(resolve)),
            ...terminal.options,
        });
        await terminal.press("a", keys.enter, "b", keys.enter, keys.controlD);
        expect(checks).toHaveLength(1);

        checks[0]!("Taken");
        await expect(terminal.screen()).resolves.toContain("Taken");
        await terminal.press("c", keys.enter);
        checks[1]!(undefined);

        await expect(answer).resolves.toEqual(value("ac"));
    });

    it("ignores a late result of validate after Ctrl+C", async () => {
        const terminal = createFakeTerminal();
        let check: (message: string) => void = () => undefined;
        const answer = promptText({
            question: "Name",
            validate: () =>
                new Promise((resolve) => {
                    check = resolve;
                }),
            ...terminal.options,
        });
        await terminal.press(keys.enter, keys.controlC);
        check("late");

        await expect(answer).resolves.toMatchObject({ reason: "cancelled" });
        await expect(terminal.screen()).resolves.toEqual(["× Name"]);
    });

    it.each([
        [
            "throws",
            () => {
                throw new TypeError("broken");
            },
        ],
        ["rejects", () => Promise.reject(new TypeError("broken"))],
    ])("passes on the error when validate %s", async (_name, validate) => {
        const terminal = createFakeTerminal();
        const answer = promptText({
            question: "Name",
            validate,
            ...terminal.options,
        });
        const rejected = expect(answer).rejects.toThrow("broken");
        await terminal.press(keys.enter);
        await rejected;

        expect(terminal.input.isRaw).toBe(false);
        expect(terminal.input.listenerCount("keypress")).toBe(0);
    });

    it("never returns a cut answer", async () => {
        const terminal = createFakeTerminal();
        const answer = promptText({ question: "Name", ...terminal.options });
        await terminal.press("x".repeat(10_001), keys.enter, "y");

        await expect(terminal.screen()).resolves.toContain(
            "The answer is too long: delete text, the limit is 10000 characters",
        );
        await terminal.press(keys.left, keys.enter);
        await terminal.press(keys.end, keys.backspace, "z", keys.enter);

        await expect(answer).resolves.toEqual(value(`${"x".repeat(9999)}z`));
    });

    it.each([
        ["Delete at the end", [keys.delete]],
        ["Backspace at the start", [keys.home, keys.backspace]],
        ["Ctrl+U at the start", [keys.home, keys.controlU]],
    ])("keeps a cut answer back after %s", async (_name, chunks) => {
        const { result } = await ask([
            "x".repeat(10_001),
            ...chunks,
            keys.enter,
            keys.controlC,
        ]);

        expect(result).toMatchObject({ reason: "cancelled" });
    });

    it.each([
        ["Home", [keys.home], `> A${"x".repeat(76)}`, 2],
        ["Left", [keys.left], `> ${"x".repeat(77)}`, 79],
        ["Right", [keys.home, keys.right], `> A${"x".repeat(76)}`, 3],
        ["End", [keys.home, keys.end], `> ${"x".repeat(76)}Z`, 79],
    ])(
        "moves the cursor with %s while the answer is too long",
        async (_name, chunks, row, column) => {
            const terminal = createFakeTerminal();
            const answer = promptText({ question: "Q", ...terminal.options });
            await terminal.press(`A${"x".repeat(9998)}Z!`, ...chunks);

            await expect(terminal.screen()).resolves.toEqual([
                "? Q",
                row,
                "The answer is too long: delete text, the limit is 10000 characters",
            ]);
            await expect(terminal.cursor()).resolves.toEqual({
                row: 1,
                column,
            });
            await terminal.press(keys.controlC);
            await answer;
        },
    );

    it("rejects when the output cannot be written to", async () => {
        const terminal = createFakeTerminal();
        terminal.output.write = () => {
            throw new Error("closed");
        };

        await expect(
            promptText({ question: "Name", ...terminal.options }),
        ).rejects.toThrow("closed");
        expect(terminal.input.isRaw).toBe(false);
        expect(terminal.input.readableFlowing).not.toBe(true);
    });

    it("removes codes from the question, the default and errors", async () => {
        const terminal = createFakeTerminal();
        const answer = promptText({
            question: "\u001B[2JBranch\r\nfeat\u202E/x\u0007",
            defaultValue: "a\u001B[2Jb",
            validate: () => "bad\n\u001B[1Aname",
            ...terminal.options,
        });
        await terminal.press(keys.enter);

        await expect(terminal.screen()).resolves.toEqual([
            "? Branch feat/x (ab)",
            ">",
            "bad name",
        ]);
        await terminal.press(keys.controlC);
        await answer;
    });
});
