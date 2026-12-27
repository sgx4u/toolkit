import { spawn } from "node:child_process";
import { constants } from "node:os";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { OnShutdownArgumentsType } from "./on-shutdown.type.js";

const isWindows = process.platform === "win32";

/** The signals the tests in this process emit; nothing else listens to them. */
const first = "SIGUSR2";
const second = "SIGBREAK";

afterEach(() => {
    process.removeAllListeners(first);
    process.removeAllListeners(second);
    vi.restoreAllMocks();
    vi.useRealTimers();
    // The state every loaded copy shares.
    Reflect.deleteProperty(globalThis, Symbol.for("@sgx4u/cli.onShutdown"));
});

/** Loads the function without what earlier tests left, and catches the exit. */
async function load() {
    vi.resetModules();
    const { onShutdown } = await import("./on-shutdown.js");
    const exit = vi
        .spyOn(process, "exit")
        .mockImplementation((() => undefined) as () => never);
    const register = (options: Partial<OnShutdownArgumentsType>) =>
        onShutdown({ run: () => undefined, signals: [first], ...options });
    return { onShutdown, register, exit };
}

/** Raises a signal inside this process only. */
function raise(signal: NodeJS.Signals = first): void {
    process.emit(signal, signal);
}

describe("onShutdown", () => {
    it("runs the cleanup once with the signal, then exits with 0", async () => {
        const { register, exit } = await load();
        const run = vi.fn();
        register({ run });

        raise();
        raise();

        await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(0));
        expect(run).toHaveBeenCalledTimes(1);
        expect(run.mock.calls[0]![0].reason).toBe(first);
        expect(run.mock.calls[0]![0].signal.aborted).toBe(false);
        expect(exit).toHaveBeenCalledTimes(1);
    });

    it("listens for the three usual signals by default", async () => {
        const { onShutdown } = await load();
        const signals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
        const count = () => signals.map((name) => process.listenerCount(name));
        const before = count();

        const remove = onShutdown({ run: () => undefined });
        expect(count()).toEqual(before.map((value) => value + 1));

        remove();
        expect(count()).toEqual(before);
    });

    it("runs all cleanups at the same time, also those of other signals", async () => {
        const { register, exit } = await load();
        const started: string[] = [];
        let finish = (): void => undefined;
        register({
            run: () =>
                new Promise<void>((resolve) => {
                    started.push("a");
                    finish = resolve;
                }),
        });
        register({ run: () => void started.push("b"), signals: [second] });

        raise();

        expect(started).toEqual(["a", "b"]);
        expect(exit).not.toHaveBeenCalled();
        finish();
        await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(0));
    });

    it("waits for the cleanups of every loaded copy of the package", async () => {
        const one = await load();
        const two = await load();
        expect(two.onShutdown).not.toBe(one.onShutdown);
        let finish = (): void => undefined;
        const run = vi.fn();
        const removed = vi.fn();
        two.register({
            run: () =>
                new Promise<void>((resolve) => {
                    finish = resolve;
                }),
        });
        one.register({ run });
        one.register({ run: removed })();
        expect(process.listenerCount(first)).toBe(1);

        raise();

        await vi.waitFor(() => expect(run).toHaveBeenCalled());
        await new Promise((resolve) => setImmediate(resolve));
        expect(two.exit).not.toHaveBeenCalled();
        finish();
        await vi.waitFor(() => expect(two.exit).toHaveBeenCalledWith(0));
        expect(two.exit).toHaveBeenCalledTimes(1);
        expect(removed).not.toHaveBeenCalled();
    });

    it("keeps one listener for each signal and removes it with the last cleanup", async () => {
        const { register } = await load();
        const removeFirst = register({ signals: [first, first] });
        const removeSecond = register({});
        expect(process.listenerCount(first)).toBe(1);

        removeFirst();
        removeFirst();
        expect(process.listenerCount(first)).toBe(1);

        removeSecond();
        expect(process.listenerCount(first)).toBe(0);
    });

    it.each([
        [
            "throws",
            (): void => {
                throw new Error("no");
            },
        ],
        ["rejects", () => Promise.reject(new Error("no"))],
    ])(
        "exits with 1 after the others when a cleanup %s",
        async (_name, run) => {
            const { register, exit } = await load();
            const onError = vi.fn();
            const other = vi.fn();
            register({ run, onError });
            register({ run: other });

            raise();

            await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(1));
            expect(onError).toHaveBeenCalledWith(new Error("no"));
            expect(other).toHaveBeenCalled();
        },
    );

    it("writes the error to the console by default, also when onError throws", async () => {
        const { register, exit } = await load();
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const failure = new Error("cleanup");
        const report = new Error("report");
        register({ run: () => Promise.reject(failure) });
        register({
            run: () => Promise.reject(failure),
            onError: () => {
                throw report;
            },
        });

        raise();

        await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(1));
        expect(log).toHaveBeenCalledWith(failure);
        expect(log).toHaveBeenCalledWith(failure, report);
    });

    it("goes on when an async onError rejects", async () => {
        const { register, exit } = await load();
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const failure = new Error("cleanup");
        const report = new Error("report");
        let finish = (): void => undefined;
        register({
            run: () => Promise.reject(failure),
            onError: () => Promise.reject(report),
        });
        register({
            run: () =>
                new Promise<void>((resolve) => {
                    finish = resolve;
                }),
        });

        raise();

        await vi.waitFor(() =>
            expect(log).toHaveBeenCalledWith(failure, report),
        );
        expect(exit).not.toHaveBeenCalled();
        finish();
        await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(1));
    });

    it.each([
        ["never settles", false],
        ["resolves when it is aborted", true],
    ])(
        "aborts and exits with 1 when the time passes and the cleanup %s",
        async (_name, resolvesOnAbort) => {
            const { register, exit } = await load();
            const onError = vi.fn();
            let given: AbortSignal | undefined;
            register({
                timeout: 20,
                onError,
                run: ({ signal }) =>
                    new Promise<void>((resolve) => {
                        given = signal;
                        if (resolvesOnAbort) {
                            signal.addEventListener("abort", () => resolve());
                        }
                    }),
            });

            raise();

            await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(1));
            expect(given?.aborted).toBe(true);
            expect(onError.mock.calls[0]![0]).toBe(given?.reason);
            expect((given?.reason as Error).name).toBe("TimeoutError");
        },
    );

    it("waits 10 seconds by default", async () => {
        const { register, exit } = await load();
        vi.useFakeTimers();
        register({ run: () => new Promise(() => {}), onError: () => {} });

        raise();

        await vi.advanceTimersByTimeAsync(9999);
        expect(exit).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
        expect(exit).toHaveBeenCalledWith(1);
    });

    it("forces the exit on a signal 500 milliseconds after the first", async () => {
        const { register, exit } = await load();
        const now = vi.spyOn(performance, "now").mockReturnValue(1000);
        register({ run: () => new Promise(() => {}), signals: ["SIGINT"] });
        const listener = process.listeners("SIGINT").at(-1)!;

        // The listener is called directly, so nothing else gets SIGINT.
        listener("SIGINT");
        now.mockReturnValue(1499);
        listener("SIGINT");
        expect(exit).not.toHaveBeenCalled();

        now.mockReturnValue(1500);
        listener("SIGINT");
        expect(exit).toHaveBeenCalledWith(128 + constants.signals.SIGINT);
        process.removeListener("SIGINT", listener);
    });

    it("ignores a removal and a new cleanup once the shutdown has started", async () => {
        const { register, exit } = await load();
        const late = vi.fn();
        const other = vi.fn();
        let removeOther = (): void => undefined;
        register({
            run: () => {
                removeOther();
                register({ run: late, signals: [second] });
            },
        });
        removeOther = register({ run: other });

        raise();

        await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(0));
        expect(other).toHaveBeenCalled();
        expect(late).not.toHaveBeenCalled();
        expect(process.listenerCount(first)).toBe(1);
        expect(process.listenerCount(second)).toBe(0);
    });

    it.each([0, -1, Number.NaN, 2_147_483_648])(
        "refuses a timeout of %s",
        async (timeout) => {
            const { register } = await load();

            expect(() => register({ timeout })).toThrow(
                new RangeError(
                    `onShutdown: timeout must be above 0 and at most 2147483647, received ${timeout}`,
                ),
            );
            expect(process.listenerCount(first)).toBe(0);
        },
    );

    it.each(["SIGKILL", "SIGSTOP"] as const)(
        "refuses %s and listens for nothing",
        async (signal) => {
            const { register } = await load();

            expect(() => register({ signals: [first, signal] })).toThrow(
                `onShutdown: signals must be without SIGKILL and SIGSTOP, received ${signal}`,
            );
            expect(process.listenerCount(first)).toBe(0);
        },
    );
});

/**
 * Lets a child Node run the source: a relative `.js` import of a `.ts` file
 * is that `.ts` file.
 */
const loader = `data:text/javascript,${encodeURIComponent(
    `import { registerHooks } from "node:module";
    registerHooks({ resolve(specifier, context, next) {
        const isSource = context.parentURL?.endsWith(".ts") === true && /^\\..*\\.js$/.test(specifier);
        return next(isSource ? specifier.slice(0, -3) + ".ts" : specifier, context);
    } });`,
)}`;
const source = new URL("./on-shutdown.ts", import.meta.url).href;

/**
 * Runs a script that has `onShutdown` in a child of its own. `whenReady` is
 * called when the script first writes `ready`.
 */
function runChild(
    script: string,
    whenReady?: (kill: (signal: NodeJS.Signals) => void) => void,
): Promise<{ code: number | null; signal: string | null; output: string }> {
    const child = spawn(process.execPath, [
        "--import",
        loader,
        "--input-type=module",
        "-e",
        `import { onShutdown } from ${JSON.stringify(source)};\n${script}`,
    ]);
    let output = "";
    let isReady = false;
    for (const stream of [child.stdout, child.stderr]) {
        stream.on("data", (chunk: Buffer) => {
            output += String(chunk);
            if (isReady || !output.includes("ready")) return;
            isReady = true;
            whenReady?.((signal) => child.kill(signal));
        });
    }
    return new Promise((resolve) => {
        child.on("close", (code, signal) => resolve({ code, signal, output }));
    });
}

describe("onShutdown in a program of its own", () => {
    it("does not keep the program running", async () => {
        const result = await runChild(
            `onShutdown({ run: () => console.log("cleanup") });`,
        );

        expect(result).toEqual({ code: 0, signal: null, output: "" });
    }, 30_000);

    it("exits after the cleanup although the program still has work", async () => {
        const result = await runChild(
            `setInterval(() => {}, 1000);
            onShutdown({ run: ({ reason }) => console.log("cleanup", reason) });
            process.emit("SIGTERM", "SIGTERM");`,
        );

        expect(result).toEqual({
            code: 0,
            signal: null,
            output: "cleanup SIGTERM\n",
        });
    }, 30_000);

    it("exits with 1 when a cleanup hangs with nothing left to wait for", async () => {
        const result = await runChild(
            `onShutdown({ timeout: 50, run: () => new Promise(() => {}) });
            process.emit("SIGTERM", "SIGTERM");`,
        );

        expect(result.code).toBe(1);
        expect(result.output).toContain("TimeoutError");
    }, 30_000);

    it.skipIf(isWindows)(
        "runs the cleanup for a signal of the system",
        async () => {
            const result = await runChild(
                `const timer = setInterval(() => {}, 1000);
                onShutdown({ run: ({ reason }) => console.log(reason) });
                console.log("ready");`,
                (kill) => kill("SIGTERM"),
            );

            expect(result).toEqual({
                code: 0,
                signal: null,
                output: "ready\nSIGTERM\n",
            });
        },
        30_000,
    );

    it.skipIf(isWindows)(
        "forces the exit on a second signal of the system",
        async () => {
            const result = await runChild(
                `setInterval(() => {}, 1000);
                onShutdown({ run: () => new Promise(() => {
                    setTimeout(() => process.kill(process.pid, "SIGINT"), 600);
                }) });
                console.log("ready");`,
                (kill) => kill("SIGINT"),
            );

            expect(result.code).toBe(130);
        },
        30_000,
    );
});
