import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeTerminal, settle } from "../utils/fake-terminal.util.js";
import { createProgressBar } from "./create-progress-bar.js";

beforeEach(() => {
    vi.useFakeTimers({
        toFake: ["setInterval", "clearInterval", "performance"],
    });
});

afterEach(() => {
    vi.useRealTimers();
});

describe("createProgressBar in a terminal", () => {
    it("draws the bar, the numbers and the time left", async () => {
        const terminal = createFakeTerminal({ columns: 41 });
        const bar = createProgressBar({
            text: "Copying",
            total: 200,
            ...terminal.options,
        });
        await expect(terminal.screen()).resolves.toEqual([
            `Copying ${"░".repeat(23)} 0% 0/200`,
        ]);
        vi.advanceTimersByTime(10_000);
        bar.increment(50);
        await expect(terminal.screen()).resolves.toEqual([
            `Copying ${"█".repeat(2)}${"░".repeat(9)} 25% 50/200 0:30 left`,
        ]);
        bar.log("one file skipped");
        bar.update({ value: 200, text: "Checking" });
        await expect(terminal.screen()).resolves.toEqual([
            "one file skipped",
            `Checking ${"█".repeat(18)} 100% 200/200`,
        ]);
        bar.succeed("Copied");
        await expect(terminal.screen()).resolves.toEqual([
            "one file skipped",
            "√ Copied",
        ]);
        const count = terminal.written.length;
        bar.increment();
        bar.update({ value: 1 });
        bar.log("x");
        bar.fail();
        bar.stop();
        await settle();
        expect(terminal.written).toHaveLength(count);
    });

    it("leaves the bar out of a narrow window", async () => {
        const terminal = createFakeTerminal({ columns: 21 });
        const bar = createProgressBar({
            text: "Copying",
            total: 10,
            ...terminal.options,
        });
        await expect(terminal.screen()).resolves.toEqual(["Copying 0% 0/10"]);
        await terminal.resize(11);
        await expect(terminal.screen()).resolves.toEqual(["Copying..."]);
        bar.stop();
        expect(vi.getTimerCount()).toBe(0);
    });

    it("writes hours, and nothing past the end", async () => {
        const terminal = createFakeTerminal();
        const bar = createProgressBar({
            text: "a",
            total: 100,
            ...terminal.options,
        });
        vi.advanceTimersByTime(60_000);
        bar.update({ value: 1 });
        const [row] = await terminal.screen();
        expect(row).toMatch(/ 1% 1\/100 1:39:00 left$/);
        bar.update({ value: 120 });
        await expect(terminal.screen()).resolves.toEqual([
            `a ${"█".repeat(30)} 100% 120/100`,
        ]);
        bar.stop();
    });
});

describe("createProgressBar without a terminal", () => {
    /** A bar that writes lines, with what it wrote. */
    function createPlain(total: number, formatValue?: (n: number) => string) {
        const terminal = createFakeTerminal();
        const bar = createProgressBar({
            text: "Copying",
            total,
            output: terminal.output,
            isInteractive: false,
            ...(formatValue && { formatValue }),
        });

        return { bar, read: () => terminal.written.join("") };
    }

    it("writes a line at most every 5 seconds", async () => {
        const { bar, read } = createPlain(3, (value) => `${value} kB`);
        bar.increment();
        vi.advanceTimersByTime(5000);
        bar.increment();
        bar.increment(0.99);
        bar.fail();
        await settle();
        expect(read()).toBe(
            "Copying 0% 0 kB/3 kB\nCopying 66% 2 kB/3 kB\n× Copying 99% 2.99 kB/3 kB\n",
        );
    });

    it("counts work of no size as done and takes a new total", async () => {
        const { bar, read } = createPlain(0);
        bar.update({ total: 4 });
        bar.succeed();
        await settle();
        expect(read()).toBe("Copying 100% 0/0\n√ Copying 0% 0/4\n");
    });

    it("refuses a total that is no amount, and frees the output", () => {
        for (const total of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
            expect(() => createPlain(total)).toThrow(
                "createProgressBar: total must be a finite number of 0 or more",
            );
        }
        const terminal = createFakeTerminal();
        const first = createProgressBar({
            text: "a",
            total: 1,
            ...terminal.options,
        });
        expect(() =>
            createProgressBar({ text: "b", total: 1, ...terminal.options }),
        ).toThrow("createProgressBar: the output is already in use");
        first.stop();
    });
});
