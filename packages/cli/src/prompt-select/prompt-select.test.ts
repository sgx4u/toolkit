import { describe, expect, it } from "vitest";
import { createFakeTerminal, keys } from "../utils/fake-terminal.util.js";
import { promptSelect } from "./prompt-select.js";

const options = [
    { value: 1, label: "One" },
    { value: 2, label: "Two", hint: "even" },
    { value: 3, label: "Three" },
];

/** Many numbered options. */
const many = Array.from({ length: 120 }, (_, index) => ({
    value: index,
    label: `Item ${index}`,
}));

describe("promptSelect", () => {
    it("shows the list with the cursor on the active row", async () => {
        const terminal = createFakeTerminal();
        const answer = promptSelect({
            question: "Pick",
            options,
            ...terminal.options,
        });
        await terminal.press(keys.down);

        await expect(terminal.screen()).resolves.toEqual([
            "? Pick",
            "  One",
            "> Two (even)",
            "  Three",
        ]);
        await expect(terminal.cursor()).resolves.toEqual({ row: 2, column: 0 });
        await terminal.press(keys.enter);

        await expect(answer).resolves.toEqual({ success: true, value: 2 });
        await expect(terminal.screen()).resolves.toEqual(["√ Pick: Two"]);
    });

    it.each([
        ["Down", [keys.down], 2],
        ["Up from the first", [keys.up], 3],
        ["Down from the last", [keys.end, keys.down], 1],
        ["End and Home", [keys.end, keys.home], 1],
        ["a filter", ["tw"], 2],
        ["a filter in capitals", ["THR"], 3],
        ["Backspace in a filter", ["twx", keys.backspace], 2],
        ["Backspace to no filter", ["x", keys.backspace, keys.backspace], 1],
        ["a filter and arrows", ["t", keys.down], 3],
    ])("chooses with %s", async (_name, chunks, value) => {
        const terminal = createFakeTerminal();
        const answer = promptSelect({
            question: "Pick",
            options,
            ...terminal.options,
        });
        await terminal.press(...chunks, keys.enter);

        await expect(answer).resolves.toEqual({ success: true, value });
    });

    it.each([
        ["a composed label, typed decomposed", "Caf\u00E9", ["Cafe\u0301"]],
        ["a decomposed label, typed composed", "Cafe\u0301", ["Caf\u00E9"]],
        ["an accent typed after its letter", "Caf\u00E9", ["cafe", "\u0301"]],
        [
            "Backspace over an accent",
            "Cafeteria",
            ["cafe\u0301", keys.backspace, "e"],
        ],
    ])("matches %s", async (_name, label, chunks) => {
        const terminal = createFakeTerminal();
        const answer = promptSelect({
            question: "Pick",
            options: [
                { value: 1, label: "One" },
                { value: 2, label },
            ],
            ...terminal.options,
        });
        await terminal.press(...chunks, keys.enter, keys.controlC);

        await expect(answer).resolves.toEqual({ success: true, value: 2 });
    });

    it.each([
        ["in capitals", ["ΟΔΟΣ"]],
        ["in small letters", ["οδοσ"]],
        ["with a final sigma", ["οδος"]],
        ["by one sigma", ["σ"]],
        ["after Backspace", ["ΟΔΟΣx", keys.backspace]],
    ])("finds a Greek label typed %s", async (_name, chunks) => {
        const terminal = createFakeTerminal();
        const answer = promptSelect({
            question: "Pick",
            options: [
                { value: 1, label: "One" },
                { value: 2, label: "ΟΔΟΣ" },
            ],
            ...terminal.options,
        });
        await terminal.press(...chunks, keys.enter, keys.controlC);

        await expect(answer).resolves.toEqual({ success: true, value: 2 });
    });

    it("keeps a question of two rows in a short window", async () => {
        const terminal = createFakeTerminal({ columns: 20, rows: 8 });
        const answer = promptSelect({
            question: "Pick one of the items",
            options: many,
            ...terminal.options,
        });

        await expect(terminal.screen()).resolves.toEqual([
            "? Pick one of the",
            "  items",
            "> Item 0",
            "  Item 1",
            "  Item 2",
            "  Item 3",
            "1/120",
        ]);
        await terminal.press(keys.enter);
        await answer;
    });

    it("starts at the default", async () => {
        const terminal = createFakeTerminal();
        const answer = promptSelect({
            question: "Pick",
            options,
            defaultValue: 3,
            ...terminal.options,
        });
        await terminal.press(keys.enter);

        await expect(answer).resolves.toEqual({ success: true, value: 3 });
    });

    it("accepts nothing while nothing matches", async () => {
        const terminal = createFakeTerminal();
        const answer = promptSelect({
            question: "Pick",
            options,
            ...terminal.options,
        });
        await terminal.press("zz", keys.enter, keys.down, keys.up);

        await expect(terminal.screen()).resolves.toEqual([
            "? Pick",
            "Filter: zz",
            "No matches",
        ]);
        await terminal.press(keys.backspace, keys.backspace, keys.enter);
        await expect(answer).resolves.toEqual({ success: true, value: 1 });
    });

    it("scrolls 10 options and counts the hidden ones", async () => {
        const terminal = createFakeTerminal();
        const answer = promptSelect({
            question: "Pick",
            options: many,
            ...terminal.options,
        });
        await terminal.press(keys.pageDown, keys.pageDown, keys.up);
        const screen = await terminal.screen();

        expect(screen).toHaveLength(12);
        expect(screen.at(-1)).toBe("20/120");
        expect(screen).toContain("> Item 19");
        await terminal.press(keys.pageUp, keys.enter);
        await expect(answer).resolves.toEqual({ success: true, value: 9 });
    });

    it.each([1, 2, 3, 4, 6])(
        "keeps the active option in a window of %i rows",
        async (rows) => {
            const terminal = createFakeTerminal({ rows });
            const answer = promptSelect({
                question: "Pick",
                options: many,
                ...terminal.options,
            });
            await terminal.press(keys.end);
            const screen = await terminal.screen();

            expect(screen.join("\n")).toContain("> Item 119");
            await terminal.press(keys.enter);
            await expect(answer).resolves.toEqual({
                success: true,
                value: 119,
            });
        },
    );

    it("cuts long labels and cleans hostile ones", async () => {
        const terminal = createFakeTerminal({ columns: 20 });
        const answer = promptSelect({
            question: "Pick",
            options: [
                { value: "a", label: "x\u001B[2J\r\ny" },
                { value: "b", label: "あ".repeat(30), hint: "h\u001B[1A" },
            ],
            ...terminal.options,
        });

        await expect(terminal.screen()).resolves.toEqual([
            "? Pick",
            "> x y",
            `  ${"あ".repeat(7)}...`,
        ]);
        await terminal.press(keys.enter);
        await expect(answer).resolves.toEqual({ success: true, value: "a" });
    });

    it("returns the same object as the option holds", async () => {
        const value = { id: 1 };
        const terminal = createFakeTerminal();
        const answer = promptSelect({
            question: "Pick",
            options: [{ value, label: "A" }],
            defaultValue: value,
            ...terminal.options,
        });
        await terminal.press(keys.enter);
        const result = await answer;

        expect(result.success && result.value).toBe(value);
    });

    it("throws for no options and an unknown default", async () => {
        const terminal = createFakeTerminal();
        await expect(
            promptSelect({ question: "Q", options: [], isInteractive: false }),
        ).rejects.toThrow(
            new RangeError(
                "promptSelect: options must be a list with at least one option, received 0 options",
            ),
        );
        await expect(
            promptSelect({
                question: "Q",
                options,
                defaultValue: 4 as 1,
                ...terminal.options,
            }),
        ).rejects.toThrow(
            "promptSelect: defaultValue must be one of the option values, received 4",
        );
        await expect(
            promptSelect({
                question: "Q",
                options: [{ value: { id: 1 }, label: "A" }],
                defaultValue: { id: 1 },
                ...terminal.options,
            }),
        ).rejects.toThrow("received another object");
    });
});
