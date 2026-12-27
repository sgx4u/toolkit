import { describe, expect, it } from "vitest";
import { createFakeTerminal, keys } from "../utils/fake-terminal.util.js";
import { promptPassword } from "./prompt-password.js";

describe("promptPassword", () => {
    it("never writes the value and hides its length at the end", async () => {
        const terminal = createFakeTerminal();
        const answer = promptPassword({
            question: "Token",
            ...terminal.options,
        });
        await terminal.press("QXZ", "あ", "👨‍👩‍👧‍👦");

        await expect(terminal.screen()).resolves.toEqual([
            "? Token",
            "> *****",
        ]);
        await terminal.press(keys.backspace, keys.enter);

        await expect(answer).resolves.toEqual({
            success: true,
            value: "QXZあ",
        });
        await expect(terminal.screen()).resolves.toEqual(["√ Token: ********"]);
        expect(terminal.written.join("")).not.toMatch(/[QXZあ]/u);
    });

    it("keeps the value out of the output when validate refuses", async () => {
        const terminal = createFakeTerminal();
        const answer = promptPassword({
            question: "Token",
            validate: (value) => (value === "QQ" ? "Wrong" : undefined),
            ...terminal.options,
        });
        await terminal.press("QQ", keys.enter);
        await expect(terminal.screen()).resolves.toContain("Wrong");
        await terminal.press(keys.controlC);

        await expect(answer).resolves.toEqual({
            success: false,
            reason: "cancelled",
            message: "The question was cancelled",
        });
        expect(terminal.written.join("")).not.toContain("QQ");
    });
});
