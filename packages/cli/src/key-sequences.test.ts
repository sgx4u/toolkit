import { describe, expect, it } from "vitest";
import { promptText } from "./index.js";
import { createFakeTerminal } from "./utils/fake-terminal.util.js";

/**
 * Key sequences of terminals, from `test/parallel/test-readline-keys.js` of
 * Node.js, under its licence:
 *
 * Copyright Node.js contributors. All rights reserved.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a
 * copy of this software and associated documentation files (the "Software"),
 * to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense,
 * and/or sell copies of the Software, and to permit persons to whom the
 * Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
 * FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
 * DEALINGS IN THE SOFTWARE.
 */
const sequences = {
    left: ["\u001B[D", "\u001BOD", "\u001B[d", "\u001BOd", "\u001B[2D"],
    right: ["\u001B[C", "\u001BOC", "\u001B[c", "\u001BOc"],
    home: [
        "\u001B[H",
        "\u001BOH",
        "\u001B[1~",
        "\u001B[7~",
        "\u001B[7$",
        "\u001B[7^",
        "\u001B[5H",
        "\u001B[1;5H",
    ],
    end: ["\u001B[F", "\u001BOF", "\u001B[4~", "\u001B[8~", "\u001B[8^"],
    delete: ["\u001B[3~", "\u001B[3$", "\u001B[3^"],
    backspace: ["\b", "\u007F", "\u001B\b", "\u001B\u007F"],
    enter: ["\r", "\n", "\u001B\r", "\u001B\n"],
};

/** Keys that are typed before the sequence, and the answer they lead to. */
const cases: Record<keyof typeof sequences, [string, string]> = {
    left: ["ab", "a*b"],
    right: ["ab\u001B[H", "a*b"],
    home: ["ab", "*ab"],
    end: ["ab\u001B[H", "ab*"],
    delete: ["ab\u001B[H", "*b"],
    backspace: ["ab", "a*"],
    enter: ["ab", "ab"],
};

describe("key sequences", () => {
    it.each(
        Object.entries(sequences).flatMap(([name, list]) =>
            list.map(
                (sequence) =>
                    [name as keyof typeof sequences, sequence] as const,
            ),
        ),
    )("reads %s from %j", async (name, sequence) => {
        const [before, expected] = cases[name];
        const terminal = createFakeTerminal();
        const answer = promptText({ question: "Q", ...terminal.options });
        await terminal.press(before, sequence);
        if (name !== "enter") await terminal.press("*", "\r");

        await expect(answer).resolves.toEqual({
            success: true,
            value: expected,
        });
    });
});
