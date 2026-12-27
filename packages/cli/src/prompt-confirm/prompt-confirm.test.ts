import { describe, expect, it } from "vitest";
import { createFakeTerminal, keys } from "../utils/fake-terminal.util.js";
import { promptConfirm } from "./prompt-confirm.js";

describe("promptConfirm", () => {
    it.each([
        [["y"], undefined, true],
        [["Y"], undefined, true],
        [["n"], true, false],
        [["N"], undefined, false],
        [["yes"], undefined, true],
        [[], true, true],
        [[], false, false],
        [["y", keys.backspace], false, false],
        [["n", "x", "y"], undefined, true],
    ])("answers %j with default %s", async (chunks, defaultValue, value) => {
        const terminal = createFakeTerminal();
        const answer = promptConfirm({
            question: "Delete it?",
            ...(defaultValue === undefined ? {} : { defaultValue }),
            ...terminal.options,
        });
        await terminal.press(...chunks, keys.enter);

        await expect(answer).resolves.toEqual({ success: true, value });
        await expect(terminal.screen()).resolves.toEqual([
            `√ Delete it? ${value ? "Yes" : "No"}`,
        ]);
    });

    it.each([
        [undefined, "(y/n)"],
        [true, "(Y/n)"],
        [false, "(y/N)"],
    ])("hints the default %s", async (defaultValue, hint) => {
        const terminal = createFakeTerminal();
        const answer = promptConfirm({
            question: "Go?",
            ...(defaultValue === undefined ? {} : { defaultValue }),
            ...terminal.options,
        });
        await terminal.press("y");

        await expect(terminal.screen()).resolves.toEqual([
            `? Go? ${hint}`,
            "> Yes",
        ]);
        await terminal.press(keys.controlD);
        await expect(answer).resolves.toMatchObject({ reason: "cancelled" });
    });

    it("asks again on Enter alone without a default", async () => {
        const terminal = createFakeTerminal();
        const answer = promptConfirm({ question: "Go?", ...terminal.options });
        await terminal.press(keys.enter);

        await expect(terminal.screen()).resolves.toEqual([
            "? Go? (y/n)",
            ">",
            "Press y or n",
        ]);
        await terminal.press("n", keys.enter);
        await expect(answer).resolves.toEqual({ success: true, value: false });
    });
});
