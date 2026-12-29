import { execFile } from "node:child_process";
import { promisify, styleText } from "node:util";
import { WriteStream } from "node:tty";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
    createSpinner,
    promptConfirm,
    promptMultiSelect,
    promptPassword,
    promptSelect,
    promptText,
} from "./index.js";
import type { PromptResultType, TerminalArgumentsType } from "./index.js";
import {
    createFakeTerminal,
    keys,
    settle,
} from "./utils/fake-terminal.util.js";

const options = [{ value: 1, label: "One" }];

type AskType = (
    streams: TerminalArgumentsType & { signal?: AbortSignal },
) => Promise<PromptResultType<unknown>>;

/** Every prompt, asked with the same streams. */
const prompts: [string, AskType][] = [
    ["promptText", (streams) => promptText({ question: "Q", ...streams })],
    [
        "promptPassword",
        (streams) => promptPassword({ question: "Q", ...streams }),
    ],
    [
        "promptConfirm",
        (streams) => promptConfirm({ question: "Q", ...streams }),
    ],
    [
        "promptSelect",
        (streams) => promptSelect({ question: "Q", options, ...streams }),
    ],
    [
        "promptMultiSelect",
        (streams) => promptMultiSelect({ question: "Q", options, ...streams }),
    ],
];

afterEach(() => {
    vi.unstubAllEnvs();
});

/** Checks that a prompt left the streams as it found them. */
function expectReleased(
    terminal: ReturnType<typeof createFakeTerminal>,
    exitListeners: number,
): void {
    for (const event of ["keypress", "end", "close", "error"]) {
        expect(terminal.input.listenerCount(event)).toBeLessThanOrEqual(
            event === "end" ? 1 : 0,
        );
    }

    expect(terminal.output.listenerCount("resize")).toBe(0);
    expect(process.listenerCount("exit")).toBe(exitListeners);
    expect(terminal.rawModes.at(-1)).toBe(false);
    expect(terminal.input.isPaused()).toBe(true);
}

describe.each(prompts)("%s", (_name, ask) => {
    it.each([
        ["Ctrl+C", keys.controlC],
        ["Ctrl+D", keys.controlD],
        ["Ctrl+C after Escape", "\u001B\u0003"],
    ])("is cancelled by %s", async (_key, sequence) => {
        const terminal = createFakeTerminal();
        const exitListeners = process.listenerCount("exit");
        const answer = ask(terminal.options);
        await terminal.press(sequence);

        await expect(answer).resolves.toEqual({
            success: false,
            reason: "cancelled",
            message: "The question was cancelled",
        });
        await expect(terminal.screen()).resolves.toEqual(["× Q"]);
        expectReleased(terminal, exitListeners);
    });

    it("is aborted by the signal", async () => {
        const terminal = createFakeTerminal();
        const exitListeners = process.listenerCount("exit");
        const controller = new AbortController();
        const answer = ask({ ...terminal.options, signal: controller.signal });
        await settle();
        controller.abort();

        await expect(answer).resolves.toEqual({
            success: false,
            reason: "aborted",
            message: "The question was aborted",
        });
        expectReleased(terminal, exitListeners);
    });

    it("draws nothing for an aborted signal or no terminal", async () => {
        const terminal = createFakeTerminal();
        await expect(
            ask({
                ...terminal.options,
                isInteractive: false,
                signal: AbortSignal.abort(),
            }),
        ).resolves.toMatchObject({ reason: "aborted" });
        await expect(
            ask({ ...terminal.options, isInteractive: false }),
        ).resolves.toEqual({
            success: false,
            reason: "notInteractive",
            message:
                "Cannot ask a question: this is not an interactive terminal",
        });
        expect(terminal.written).toEqual([]);
        expect(terminal.rawModes).toEqual([]);
    });

    it.each(["end", "destroy", "error"])(
        "ends when the input does %s",
        async (way) => {
            const terminal = createFakeTerminal();
            const exitListeners = process.listenerCount("exit");
            const answer = ask(terminal.options);
            await settle();
            if (way === "end") terminal.input.end();
            else if (way === "destroy") terminal.input.destroy();
            else terminal.input.destroy(new Error("gone"));

            await expect(answer).resolves.toEqual({
                success: false,
                reason: "inputEnded",
                message: "The input ended before the question was answered",
            });
            expect(process.listenerCount("exit")).toBe(exitListeners);
            expect(terminal.rawModes.at(-1)).toBe(false);
            await expect(ask(terminal.options)).resolves.toMatchObject({
                reason: "inputEnded",
            });
        },
    );

    it.each(["throws", "destroys"])("ends when setRawMode %s", async (way) => {
        const terminal = createFakeTerminal();
        terminal.input.setRawMode = () => {
            if (way === "throws") throw new Error("no raw mode");
            terminal.input.destroy(new Error("no raw mode"));
        };

        await expect(ask(terminal.options)).resolves.toMatchObject({
            reason: "inputEnded",
        });
        await settle();
    });

    it("refuses streams that are in use", async () => {
        const first = createFakeTerminal();
        const second = createFakeTerminal();
        const answer = ask(first.options);

        await expect(
            ask({ ...second.options, input: first.input }),
        ).rejects.toThrow("already in use");
        await expect(
            ask({ ...second.options, output: first.output }),
        ).rejects.toThrow("already in use");
        expect(() => createSpinner({ text: "a", ...first.options })).toThrow(
            "already in use",
        );

        await first.press(keys.controlC);
        await answer;
        createSpinner({ text: "a", ...first.options }).stop();
        const spinner = createSpinner({ text: "a", ...first.options });
        await expect(ask(first.options)).rejects.toThrow("already in use");
        spinner.stop();
    });
});

describe("streams", () => {
    it("restores raw mode and leaves a flowing input flowing", async () => {
        const terminal = createFakeTerminal();
        terminal.input.isRaw = true;
        terminal.input.resume();
        await settle();
        const answer = promptText({ question: "Q", ...terminal.options });
        await terminal.press(keys.enter);
        await answer;

        expect(terminal.rawModes).toEqual([true, true]);
        expect(terminal.input.isPaused()).toBe(false);
    });

    it("asks two questions in a row on one input", async () => {
        const terminal = createFakeTerminal();
        const first = promptText({ question: "A", ...terminal.options });
        await terminal.press("1", keys.enter);
        await first;
        const second = promptText({ question: "B", ...terminal.options });
        await terminal.press("2", keys.enter);

        await expect(second).resolves.toEqual({ success: true, value: "2" });
        await expect(terminal.screen()).resolves.toEqual(["√ A: 1", "√ B: 2"]);
    });
});

describe("keys typed while no question is open", () => {
    /** Types `chunks` before two questions, and gives both answers. */
    async function askTwice(...chunks: string[]): Promise<unknown[]> {
        const { input, options, press } = createFakeTerminal();
        for (const chunk of chunks) input.write(chunk);
        const first = await promptText({ question: "1", ...options });
        const second = promptText({ question: "2", ...options });
        await press("typed", keys.enter);

        return [first, await second];
    }

    it("reach the next questions", async () => {
        await expect(askTwice("a\r", "b\r")).resolves.toEqual([
            { success: true, value: "a" },
            { success: true, value: "b" },
        ]);
    });

    it("answer one question when they arrive at once", async () => {
        await expect(askTwice("a\rb\r")).resolves.toEqual([
            { success: true, value: "a" },
            { success: true, value: "typed" },
        ]);
    });
});

describe("detection", () => {
    it.each([
        ["", "", true, true],
        ["xterm", "0", true, true],
        ["xterm", "false", true, true],
        ["xterm", "true", true, false],
        ["xterm", "1", true, false],
        ["dumb", "", true, false],
        ["xterm", "", false, false],
    ])(
        "with TERM=%j CI=%j and terminals %s asks: %s",
        async (term, ci, isTTY, isAsked) => {
            vi.stubEnv("TERM", term);
            vi.stubEnv("CI", ci);
            const terminal = createFakeTerminal();
            const answer = promptText({
                question: "Q",
                input: Object.assign(terminal.input, { isTTY }),
                output: Object.assign(terminal.output, { isTTY: true }),
            });
            await terminal.press(keys.enter);

            await expect(answer).resolves.toMatchObject({ success: isAsked });
        },
    );

    it("does not ask through piped streams", async () => {
        const terminal = createFakeTerminal();
        await expect(
            promptText({
                question: "Q",
                input: terminal.input,
                output: terminal.output,
            }),
        ).resolves.toMatchObject({ reason: "notInteractive" });
        const spinner = createSpinner({ text: "a", output: terminal.output });
        spinner.stop();
        await settle();

        expect(terminal.written.join("")).toBe("a\n");
    });
});

describe("colour", () => {
    /** The output of one answered question on a colour terminal. */
    async function draw(): Promise<string> {
        const terminal = createFakeTerminal();
        const output = Object.assign(terminal.output, {
            isTTY: true,
            getColorDepth: () => WriteStream.prototype.getColorDepth(),
        });
        const answer = promptSelect({
            question: "Q",
            options,
            ...terminal.options,
            output,
        });
        await terminal.press(keys.enter);
        await answer;

        return terminal.written.join("");
    }

    it("colours what a terminal can show", async () => {
        vi.stubEnv("FORCE_COLOR", "1");

        await expect(draw()).resolves.toContain(styleText("cyan", "> One"));
    });

    it("writes no colour with NO_COLOR", async () => {
        vi.stubEnv("FORCE_COLOR", undefined);
        vi.stubEnv("NO_COLOR", "1");

        const written = await draw();
        for (const code of ["\u001B[36m", "\u001B[32m", "\u001B[39m"]) {
            expect(written).not.toContain(code);
        }
    });
});

describe("a program that ends by itself or while asked", () => {
    /** The output of a child that runs `code` with the package. */
    async function run(code: string): Promise<string> {
        const hook = `export function resolve(specifier, context, next) {
            return next(specifier.startsWith(".") && context.parentURL?.endsWith(".ts")
                ? specifier.replace(/\\.js$/, ".ts") : specifier, context);
        }`;
        const register = `import { register } from "node:module";
            register("data:text/javascript,${encodeURIComponent(hook)}");`;
        const script = `
            const { PassThrough } = await import("node:stream");
            const { writeSync } = await import("node:fs");
            const { createSpinner, promptText } = await import(${JSON.stringify(new URL("index.ts", import.meta.url).href)});
            ${code}
        `;
        const child = promisify(execFile)(
            process.execPath,
            [
                "--experimental-strip-types",
                "--no-warnings",
                "--import",
                `data:text/javascript,${encodeURIComponent(register)}`,
                "--input-type=module",
                "-e",
                script,
            ],
            // A child that stays alive is ended, so that its test fails.
            { timeout: 20_000 },
        );

        return child.then(
            ({ stdout }) => stdout,
            (error: { stdout: string }) => error.stdout,
        );
    }

    /** Opens a prompt, then runs `end`. */
    function ask(end: string): Promise<string> {
        return run(`
            const input = Object.assign(new PassThrough(), {
                setRawMode: (mode) => writeSync(1, "raw:" + mode + ";"),
            });
            void promptText({ question: "Q", input, output: new PassThrough(), isInteractive: true });
            ${end}
        `);
    }

    it.each(["throw new Error('crash');", "process.exit(3);"])(
        "leaves raw mode after %s",
        async (end) => {
            await expect(ask(end)).resolves.toBe("raw:true;raw:false;");
        },
        30_000,
    );

    it("is not kept alive by a spinner", async () => {
        await expect(
            run(`
                process.on("exit", (code) => writeSync(1, "exit:" + code));
                createSpinner({ text: "a", output: new PassThrough(), isInteractive: true });
            `),
        ).resolves.toBe("exit:0");
    }, 30_000);
});
