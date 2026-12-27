import { describe, expect, it } from "vitest";
import {
    createSpinner,
    promptMultiSelect,
    promptSelect,
    promptText,
} from "./index.js";
import { createFakeTerminal, keys } from "./utils/fake-terminal.util.js";

/**
 * The most one case may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 5000;
const hostileLength = 100_000;

const pieces = [
    "a",
    " ",
    "a ",
    "あ",
    "e\u0301",
    "👨‍👩‍👧‍👦",
    "\u001B[",
    "\u001B]",
    "\u001BP",
    "\u001B ",
    "\u202E",
    "\t",
];

/** Runs a case and fails when it takes too long. */
async function timed(run: () => Promise<void>): Promise<void> {
    const started = performance.now();
    await run();
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
}

describe("hostile input", () => {
    it.each(pieces)("draws long %j in time", async (piece) => {
        const text = piece.repeat(Math.ceil(hostileLength / piece.length));
        const terminal = createFakeTerminal();
        await timed(async () => {
            const answer = promptSelect({
                question: text,
                options: [{ value: 1, label: text, hint: text }],
                ...terminal.options,
            });
            await terminal.press(keys.controlC);
            await answer;
            createSpinner({ text, ...terminal.options }).fail(text);
        });
    });

    it.each(["x", "あ", "e\u0301", "\u001B[D"])(
        "takes a paste of %j in time",
        async (piece) => {
            const text = piece.repeat(Math.ceil(hostileLength / piece.length));
            const terminal = createFakeTerminal();
            await timed(async () => {
                const answer = promptText({
                    question: "Q",
                    ...terminal.options,
                });
                await terminal.press(text, keys.controlC);
                await answer;
            });
        },
    );

    it.each(["x", "item ", "1"])(
        "filters 10,000 options by a paste of %j in time",
        async (piece) => {
            const options = Array.from({ length: 10_000 }, (_, index) => ({
                value: index,
                label: `item ${index}`,
            }));
            const text = piece.repeat(Math.ceil(hostileLength / piece.length));
            for (const ask of [promptSelect, promptMultiSelect]) {
                const terminal = createFakeTerminal();
                await timed(async () => {
                    const answer = ask({
                        question: "Q",
                        options,
                        ...terminal.options,
                    });
                    await terminal.press(text, keys.controlC);
                    await answer;
                });
            }
        },
    );
});
