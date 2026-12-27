import { afterEach, describe, expect, it, vi } from "vitest";
import { createFakeTerminal, settle } from "../utils/fake-terminal.util.js";
import { createSpinner } from "./create-spinner.js";

afterEach(() => {
    vi.useRealTimers();
});

describe("createSpinner in a terminal", () => {
    it("turns on one row and ends with a mark", async () => {
        vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
        const terminal = createFakeTerminal();
        const spinner = createSpinner({
            text: "Building",
            ...terminal.options,
        });

        await expect(terminal.screen()).resolves.toEqual(["| Building"]);
        vi.advanceTimersByTime(100);
        await expect(terminal.screen()).resolves.toEqual(["/ Building"]);
        spinner.update("Still\nbuilding");
        await expect(terminal.screen()).resolves.toEqual(["/ Still building"]);
        spinner.log("step 1");
        await expect(terminal.screen()).resolves.toEqual([
            "step 1",
            "/ Still building",
        ]);
        spinner.succeed("Built");
        await expect(terminal.screen()).resolves.toEqual(["step 1", "√ Built"]);

        const count = terminal.written.length;
        spinner.fail();
        spinner.update("x");
        spinner.log("x");
        spinner.stop();
        spinner.succeed();
        await settle();
        expect(terminal.written).toHaveLength(count);
        expect(terminal.written.join("")).not.toContain("\u001B[?25l");
    });

    it("keeps the whole last text and fits each row", async () => {
        const terminal = createFakeTerminal({ columns: 12 });
        const spinner = createSpinner({
            text: "a very long stage of work",
            ...terminal.options,
        });
        await expect(terminal.screen()).resolves.toEqual(["| a very..."]);
        await terminal.resize(8);
        spinner.fail();

        await expect(terminal.screen()).resolves.toEqual([
            "× a",
            "  very",
            "  long",
            "  stage",
            "  of",
            "  work",
        ]);
    });

    it("erases its row on stop and writes a newline on exit", async () => {
        const terminal = createFakeTerminal();
        const before = process.listeners("exit").length;
        const spinner = createSpinner({ text: "a", ...terminal.options });
        const listener = process.listeners("exit")[before]!;
        listener(0);
        await expect(terminal.screen()).resolves.toEqual(["| a"]);
        await expect(terminal.cursor()).resolves.toMatchObject({ row: 1 });

        spinner.stop();
        expect(process.listeners("exit")).toHaveLength(before);
        expect(terminal.output.listenerCount("resize")).toBe(0);
    });

    it("throws while the output is in use and frees it", () => {
        const terminal = createFakeTerminal();
        const spinner = createSpinner({ text: "a", ...terminal.options });
        expect(() => createSpinner({ text: "b", ...terminal.options })).toThrow(
            "createSpinner: the output is already in use",
        );
        spinner.stop();
        createSpinner({ text: "b", ...terminal.options }).stop();
    });
});

describe("createSpinner without a terminal", () => {
    /** A spinner in plain mode, with what it wrote. */
    function createPlain(text: string) {
        const terminal = createFakeTerminal();
        const spinner = createSpinner({
            text,
            output: terminal.output,
            isInteractive: false,
        });

        return { spinner, terminal, read: () => terminal.written.join("") };
    }

    it("writes plain lines", async () => {
        const { spinner, read } = createPlain("Building");
        spinner.succeed("Built");
        spinner.fail();
        await settle();

        expect(read()).toBe("Building\n√ Built\n");
    });

    it("writes changed text at most once every 5 seconds", async () => {
        vi.useFakeTimers({ toFake: ["performance"] });
        const { spinner, read } = createPlain("0%");
        spinner.update("10%");
        vi.advanceTimersByTime(5000);
        spinner.update("0%");
        spinner.update("20%");
        spinner.update("30%");
        vi.advanceTimersByTime(5000);
        spinner.update("40%");
        spinner.log("half\u001B[2J\nway");
        spinner.fail();
        spinner.update("50%");
        spinner.log("after");
        await settle();

        expect(read()).toBe("0%\n20%\n40%\nhalf way\n× 40%\n");
    });

    it("ends without a line on stop", async () => {
        const { spinner, read } = createPlain("a");
        spinner.stop();
        spinner.stop();
        await settle();

        expect(read()).toBe("a\n");
    });
});
