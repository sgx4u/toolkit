import { describe, expect, it } from "vitest";
import * as terminalTopic from "./topics/terminal.topic.js";
import { createFakeTerminal, keys } from "./utils/fake-terminal.util.js";

/**
 * The input sweep: every export is called with the awkward values its types
 * allow. A prompt may only resolve, or reject with the `RangeError` it
 * documents. Every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `calls`; the first test fails until it has
 * one.
 */

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
    "\u001B",
    "\u001B]8;;",
    "\u202E",
];

type FakeType = ReturnType<typeof createFakeTerminal>;

/** Opens a prompt, types `text`, submits or cancels, and gives its result. */
async function answer(
    ask: (terminal: FakeType) => Promise<unknown>,
    text: string,
): Promise<unknown> {
    const terminal = createFakeTerminal();
    const result = ask(terminal);
    await terminal.press(text, keys.enter, keys.controlC);

    return result;
}

/** Calls `ask` with every awkward text, as argument and as typed keys. */
async function sweep(
    ask: (terminal: FakeType, text: string) => Promise<unknown>,
): Promise<void> {
    for (const text of awkwardTexts) {
        await expect(
            answer((terminal) => ask(terminal, text), text),
        ).resolves.toHaveProperty("success");
    }
}

/** A list with one awkward option. */
function list(text: string) {
    return Object.freeze([
        Object.freeze({ value: text, label: text, hint: text }),
    ]);
}

const calls: Record<string, () => Promise<void>> = {
    promptText: () =>
        sweep((terminal, text) =>
            terminalTopic.promptText(
                Object.freeze({
                    question: text,
                    defaultValue: text,
                    validate: () => undefined,
                    ...terminal.options,
                }),
            ),
        ),
    promptPassword: () =>
        sweep((terminal, text) =>
            terminalTopic.promptPassword(
                Object.freeze({ question: text, ...terminal.options }),
            ),
        ),
    promptConfirm: () =>
        sweep((terminal, text) =>
            terminalTopic.promptConfirm(
                Object.freeze({ question: text, ...terminal.options }),
            ),
        ),
    promptSelect: () =>
        sweep((terminal, text) =>
            terminalTopic.promptSelect(
                Object.freeze({
                    question: text,
                    options: list(text),
                    defaultValue: text,
                    ...terminal.options,
                }),
            ),
        ),
    promptMultiSelect: () =>
        sweep((terminal, text) =>
            terminalTopic.promptMultiSelect(
                Object.freeze({
                    question: text,
                    options: list(text),
                    defaultValues: Object.freeze([text]),
                    ...terminal.options,
                }),
            ),
        ),
    createProgressBar: async () => {
        const numbers = [0, -1, 0.5, Number.NaN, Number.POSITIVE_INFINITY];
        for (const isInteractive of [true, false]) {
            for (const text of awkwardTexts) {
                const terminal = createFakeTerminal();
                const bar = terminalTopic.createProgressBar(
                    Object.freeze({
                        text,
                        total: 2,
                        output: terminal.output,
                        isInteractive,
                    }),
                );
                expect(() => {
                    for (const value of numbers) {
                        bar.update({ value, text });
                        bar.increment(value);
                    }
                    bar.log(text);
                    bar.succeed(text);
                    bar.fail(text);
                    bar.stop();
                }).not.toThrow();
                await terminal.screen();
            }
        }
    },
    createSpinner: async () => {
        for (const isInteractive of [true, false]) {
            for (const text of awkwardTexts) {
                const terminal = createFakeTerminal();
                const spinner = terminalTopic.createSpinner(
                    Object.freeze({
                        text,
                        output: terminal.output,
                        isInteractive,
                    }),
                );
                expect(() => {
                    spinner.update(text);
                    spinner.log(text);
                    spinner.succeed(text);
                    spinner.fail(text);
                    spinner.stop();
                }).not.toThrow();
                await terminal.screen();
            }
        }
    },
};

describe("input sweep", () => {
    it("has one call for every export", () => {
        expect(Object.keys(calls).sort()).toEqual(
            Object.keys(terminalTopic).sort(),
        );
    });

    it.each(Object.keys(calls))(
        "%s answers every awkward value",
        async (name) => {
            await calls[name]!();
        },
        30_000,
    );
});
