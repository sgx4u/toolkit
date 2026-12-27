import { spawn } from "node:child_process";
import {
    chmod,
    mkdir,
    mkdtemp,
    readdir,
    readFile,
    rename,
    rm,
    symlink,
    unlink,
    utimes,
    writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FileLockError } from "../file-lock-error/file-lock-error.js";
import { withFileLock } from "./with-file-lock.js";

/** Lets a child run the source, whose imports name the `.js` files. */
const loader = `data:text/javascript,${encodeURIComponent(
    `import { registerHooks } from "node:module";
    registerHooks({ resolve(specifier, context, next) {
        const isSource = context.parentURL?.endsWith(".ts") === true && /^\\..*\\.js$/.test(specifier);
        return next(isSource ? specifier.slice(0, -3) + ".ts" : specifier, context);
    } });`,
)}`;
/** A token as a holder writes it. */
const uuid = "0f0f0f0f-1234-4abc-8def-000000000000";
const source = new URL("./with-file-lock.ts", import.meta.url).href;

let folder = "";

beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "with file lock "));
});

afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
});

/** The path of `name` in the folder of the test. */
function at(name: string): string {
    return path.join(folder, name);
}

/** Waits a number of milliseconds. */
function pause(duration: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, duration));
}

/** Makes a lock file that was last renewed a minute ago. */
async function leaveLock(file: string, content: string): Promise<void> {
    await writeFile(file, content);
    const then = new Date(Date.now() - 60_000);
    await utimes(file, then, then);
}

/** Takes the lock and holds it until the returned function is called. */
async function hold(file: string): Promise<() => Promise<unknown>> {
    let release = (): void => undefined;
    let enter = (): void => undefined;
    const entered = new Promise<void>((resolve) => (enter = resolve));
    const held = withFileLock({
        path: file,
        run: () => {
            enter();
            return new Promise<void>((resolve) => (release = resolve));
        },
    });
    await entered;

    return () => {
        release();
        return held;
    };
}

/** Starts a script that has `withFileLock` in a child of its own. */
function startChild(script: string) {
    const child = spawn(process.execPath, [
        "--import",
        loader,
        "--input-type=module",
        "-e",
        `import { withFileLock } from ${JSON.stringify(source)};\n${script}`,
    ]);
    let output = "";
    for (const stream of [child.stdout, child.stderr]) {
        stream.on("data", (chunk: Buffer) => (output += String(chunk)));
    }
    const closed = new Promise<{ code: number | null; output: string }>(
        (resolve) => {
            child.on("close", (code) => resolve({ code, output }));
        },
    );

    return { child, closed, output: () => output };
}

describe("withFileLock", () => {
    it("holds <path>.lock during the work and removes it after", async () => {
        const value = await withFileLock({
            path: at("db.json"),
            run: async () => {
                expect(await readFile(at("db.json.lock"), "utf8")).toMatch(
                    /^[0-9a-f-]{36}$/u,
                );
                return 5;
            },
        });

        expect(value).toBe(5);
        expect(await readdir(folder)).toEqual([]);
    });

    it("rejects with the error of the work and removes the lock", async () => {
        const failure = new Error("no");

        await expect(
            withFileLock({
                path: at("a"),
                run: async () => {
                    throw failure;
                },
            }),
        ).rejects.toBe(failure);

        expect(await readdir(folder)).toEqual([]);
    });

    it("runs one holder at a time in one process", async () => {
        let active = 0;
        let most = 0;

        await Promise.all(
            Array.from({ length: 10 }, () =>
                withFileLock({
                    path: at("a"),
                    run: async () => {
                        active += 1;
                        most = Math.max(most, active);
                        await pause(5);
                        active -= 1;
                    },
                }),
            ),
        );

        expect(most).toBe(1);
        expect(await readdir(folder)).toEqual([]);
    }, 30_000);

    it("runs one holder at a time across processes, past an abandoned lock", async () => {
        await writeFile(at("counter"), "0");
        await leaveLock(at("counter.lock"), uuid);
        const script = `
            import { readFile, writeFile } from "node:fs/promises";
            const file = ${JSON.stringify(at("counter"))};
            for (let turn = 0; turn < 15; turn += 1) {
                await withFileLock({ path: file, run: async () => {
                    const count = Number(await readFile(file, "utf8"));
                    await writeFile(file, String(count + 1));
                } });
            }`;

        const results = await Promise.all(
            Array.from({ length: 8 }, () => startChild(script).closed),
        );

        expect(results).toEqual(
            Array.from({ length: 8 }, () => ({ code: 0, output: "" })),
        );
        expect(await readFile(at("counter"), "utf8")).toBe("120");
        expect(await readdir(folder)).toEqual(["counter"]);
    }, 90_000);

    it("takes over the lock of a process that was killed", async () => {
        const holder = startChild(`
            setInterval(() => {}, 1000);
            await withFileLock({ path: ${JSON.stringify(at("a"))}, staleAfter: 2000, run: () => {
                console.log("held");
                return new Promise(() => {});
            } });`);
        await expect.poll(holder.output, { timeout: 20_000 }).toContain("held");
        holder.child.kill("SIGKILL");
        await holder.closed;

        const value = await withFileLock({
            path: at("a"),
            staleAfter: 2000,
            run: async () => "mine",
        });

        expect(value).toBe("mine");
        expect(await readdir(folder)).toEqual([]);
    }, 40_000);

    it("renews the lock, so long work is not taken over", async () => {
        const first = withFileLock({
            path: at("a"),
            staleAfter: 2000,
            run: async () => {
                await pause(3500);
                return "kept";
            },
        });
        await pause(100);

        await expect(
            withFileLock({
                path: at("a"),
                staleAfter: 2000,
                timeout: 3000,
                run: async () => "taken",
            }),
        ).rejects.toMatchObject({ reason: "timeout" });
        await expect(first).resolves.toBe("kept");
    }, 20_000);

    it("tries once with a timeout of 0", async () => {
        const release = await hold(at("a"));

        const error = await withFileLock({
            path: at("a"),
            timeout: 0,
            run: async () => 1,
        }).catch((thrown: unknown) => thrown);

        expect(error).toBeInstanceOf(FileLockError);
        expect(error).toMatchObject({
            name: "FileLockError",
            reason: "timeout",
        });
        await release();
    });

    it("times out on a nested call for the same file", async () => {
        await expect(
            withFileLock({
                path: at("a"),
                run: () =>
                    withFileLock({
                        path: at("a"),
                        timeout: 150,
                        run: async () => 1,
                    }),
            }),
        ).rejects.toMatchObject({ reason: "timeout" });
        expect(await readdir(folder)).toEqual([]);
    });

    it("ends the wait when the signal aborts", async () => {
        const release = await hold(at("a"));
        const controller = new AbortController();
        const reason = new Error("stop");
        setTimeout(() => controller.abort(reason), 150);

        await expect(
            withFileLock({
                path: at("a"),
                signal: controller.signal,
                run: async () => 1,
            }),
        ).rejects.toBe(reason);
        await expect(
            withFileLock({
                path: at("b"),
                signal: controller.signal,
                run: async () => 1,
            }),
        ).rejects.toBe(reason);
        await release();
    });

    it("only aborts the signal of the work when the call is aborted then", async () => {
        const controller = new AbortController();

        const value = await withFileLock({
            path: at("a"),
            signal: controller.signal,
            run: async ({ signal }) => {
                controller.abort("enough");
                expect(signal.reason).toBe("enough");
                expect(await readdir(folder)).toEqual(["a.lock"]);
                return "done";
            },
        });

        expect(value).toBe("done");
    });

    it.each([
        ["replaced", () => writeFile(at("a.lock"), "another")],
        ["removed", () => unlink(at("a.lock"))],
    ])(
        "aborts the signal and rejects when the lock is %s",
        async (_name, change) => {
            const reasons: unknown[] = [];

            await expect(
                withFileLock({
                    path: at("a"),
                    staleAfter: 2000,
                    run: async ({ signal }) => {
                        await change();
                        await new Promise((resolve) =>
                            signal.addEventListener("abort", resolve),
                        );
                        reasons.push(signal.reason);
                        return 1;
                    },
                }),
            ).rejects.toMatchObject({ reason: "lost" });
            expect(reasons).toEqual([expect.any(FileLockError)]);
        },
        20_000,
    );

    it("reports a lock lost just before the work ends", async () => {
        await expect(
            withFileLock({
                path: at("a"),
                run: () => writeFile(at("a.lock"), "another"),
            }),
        ).rejects.toMatchObject({ reason: "lost" });
        expect(await readFile(at("a.lock"), "utf8")).toBe("another");
    });

    it("counts work that blocks for staleAfter as a lost lock", async () => {
        await expect(
            withFileLock({
                path: at("a"),
                staleAfter: 2000,
                run: async () => {
                    Atomics.wait(
                        new Int32Array(new SharedArrayBuffer(4)),
                        0,
                        0,
                        2100,
                    );
                },
            }),
        ).rejects.toMatchObject({ reason: "lost" });
        expect(await readdir(folder)).toEqual([]);
    }, 20_000);

    it("prefers the error of the work to a lost lock", async () => {
        await expect(
            withFileLock({
                path: at("a"),
                run: async () => {
                    await unlink(at("a.lock"));
                    throw new Error("own");
                },
            }),
        ).rejects.toThrow("own");
    });

    it.each([
        ["removed", (job: string) => rm(job, { recursive: true })],
        ["renamed", (job: string) => rename(job, `${job} 2`)],
        [
            "replaced by a file",
            async (job: string) => {
                await rm(job, { recursive: true });
                await writeFile(job, "");
            },
        ],
    ])(
        "counts the lock as lost when its folder is %s",
        async (_name, change) => {
            await mkdir(at("job"));

            await expect(
                withFileLock({
                    path: at("job/state"),
                    run: () => change(at("job")),
                }),
            ).rejects.toMatchObject({ name: "FileLockError", reason: "lost" });
        },
    );

    it("counts a lock replaced by a folder as lost", async () => {
        await expect(
            withFileLock({
                path: at("a"),
                run: async () => {
                    await unlink(at("a.lock"));
                    await mkdir(at("a.lock"));
                },
            }),
        ).rejects.toMatchObject({ reason: "lost" });
    }, 20_000);

    it("resolves when the lock file became read-only", async () => {
        await expect(
            withFileLock({
                path: at("a"),
                run: async () => {
                    await chmod(at("a.lock"), 0o400);
                    return 1;
                },
            }),
        ).resolves.toBe(1);
        expect(await readdir(folder)).toEqual([]);
    });

    it("resolves when a claim cannot be removed after the work", async () => {
        const value = await withFileLock({
            path: at("a"),
            run: async () => {
                const token = await readFile(at("a.lock"), "utf8");
                // A folder, left long ago, stands where the claim would be.
                await mkdir(at(`.${token}.claim`));
                const then = new Date(Date.now() - 60_000);
                await utimes(at(`.${token}.claim`), then, then);
                return 1;
            },
        });

        expect(value).toBe(1);
        expect(await readdir(folder)).toContain("a.lock");
    }, 20_000);

    // Windows has no read-only folders, and root may write in one.
    it.skipIf(process.platform === "win32" || process.getuid?.() === 0)(
        "resolves and leaves the lock when its folder became read-only",
        async () => {
            await mkdir(at("job"));
            try {
                await expect(
                    withFileLock({
                        path: at("job/a"),
                        run: async () => {
                            await chmod(at("job"), 0o500);
                            return 1;
                        },
                    }),
                ).resolves.toBe(1);
                expect(await readdir(at("job"))).toEqual(["a.lock"]);
                const then = new Date(Date.now() - 60_000);
                await utimes(at("job/a.lock"), then, then);
                await expect(
                    withFileLock({
                        path: at("job/a"),
                        timeout: 0,
                        run: async () => 1,
                    }),
                ).rejects.toMatchObject({ reason: "timeout" });
            } finally {
                await chmod(at("job"), 0o700);
            }
        },
    );

    it.each([
        ["a token", uuid],
        ["nothing", ""],
        ["only NUL", "\0".repeat(36)],
    ])("takes over a stale lock that holds %s", async (_name, content) => {
        await leaveLock(at("a.lock"), content);

        await expect(
            withFileLock({ path: at("a"), timeout: 0, run: async () => 1 }),
        ).resolves.toBe(1);
        expect(await readdir(folder)).toEqual([]);
    });

    it.each([
        ["only starts with NUL characters", `${"\0".repeat(65)}real data`],
        ["holds more NUL than a token has characters", "\0".repeat(37)],
    ])("keeps a stale lock that %s", async (_name, content) => {
        await leaveLock(at("a.lock"), content);

        await expect(
            withFileLock({ path: at("a"), timeout: 0, run: async () => 1 }),
        ).rejects.toMatchObject({ reason: "timeout" });
        await expect(readdir(folder)).resolves.toEqual(["a.lock"]);
    });

    it.each([
        "../../escape",
        "lockfile v1\n".repeat(20),
        "A-B",
        "4242",
        "deadbeef",
        "a-b",
        `${uuid}\n`,
    ])("never removes a lock file that holds %j", async (content) => {
        await leaveLock(at("a.lock"), content);

        await expect(
            withFileLock({
                path: at("a"),
                timeout: 100,
                run: async () => 1,
            }),
        ).rejects.toMatchObject({ reason: "timeout" });
        expect(await readFile(at("a.lock"), "utf8")).toBe(content);
        expect(await readdir(folder)).toEqual(["a.lock"]);
    });

    it("waits for a claim and removes one that was left behind", async () => {
        await leaveLock(at("a.lock"), uuid);
        await leaveLock(at(`.${uuid}.claim`), "");

        await expect(
            withFileLock({ path: at("a"), run: async () => 1 }),
        ).resolves.toBe(1);
        expect(await readdir(folder)).toEqual([]);
    });

    it("tries once more with no time after it removed a left claim", async () => {
        await leaveLock(at("a.lock"), uuid);
        await leaveLock(at(`.${uuid}.claim`), "");

        await expect(
            withFileLock({ path: at("a"), timeout: 0, run: async () => 1 }),
        ).resolves.toBe(1);
        expect(await readdir(folder)).toEqual([]);
    });

    it("leaves a stale lock that another caller has claimed", async () => {
        await leaveLock(at("a.lock"), uuid);
        await writeFile(at(`.${uuid}.claim`), "");

        await expect(
            withFileLock({ path: at("a"), timeout: 150, run: async () => 1 }),
        ).rejects.toMatchObject({ reason: "timeout" });
        expect(await readdir(folder)).toEqual([`.${uuid}.claim`, "a.lock"]);
    });

    it("gives up removing its lock when another caller has claimed it", async () => {
        const value = await withFileLock({
            path: at("a"),
            run: async () => {
                const token = await readFile(at("a.lock"), "utf8");
                await writeFile(at(`.${token}.claim`), "");
                return 1;
            },
        });

        expect(value).toBe(1);
        expect(await readdir(folder)).toHaveLength(2);
    }, 20_000);

    it("locks and unlocks a file with the longest name that fits", async () => {
        // 250 characters and `.lock` make the 255 that a name may have.
        await expect(
            withFileLock({ path: at("a".repeat(250)), run: async () => 1 }),
        ).resolves.toBe(1);
        expect(await readdir(folder)).toEqual([]);
    });

    it("rejects a longer name before the work runs", async () => {
        let hasRun = false;

        await expect(
            withFileLock({
                path: at("a".repeat(251)),
                timeout: 0,
                run: async () => (hasRun = true),
            }),
        ).rejects.toHaveProperty("code");
        expect(hasRun).toBe(false);
        expect(await readdir(folder)).toEqual([]);
    });

    it("shares one lock between a linked folder and its target", async () => {
        await mkdir(at("real"));
        await symlink(at("real"), at("shortcut"), "junction");
        const release = await hold(at("real/a"));

        await expect(
            withFileLock({
                path: at("shortcut/a"),
                timeout: 0,
                run: async () => 1,
            }),
        ).rejects.toMatchObject({ reason: "timeout" });
        await release();
    });

    it("rejects with the error of Node when the folder is missing", async () => {
        await expect(
            withFileLock({ path: at("missing/a"), run: async () => 1 }),
        ).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("rejects when the lock cannot be read", async () => {
        await mkdir(at("a.lock"));

        await expect(
            withFileLock({ path: at("a"), timeout: 0, run: async () => 1 }),
        ).rejects.toHaveProperty("code");
    }, 20_000);

    it.each([
        { timeout: -1 },
        { timeout: Number.NaN },
        { timeout: 2_147_483_648 },
        { staleAfter: 1999 },
        { staleAfter: Number.POSITIVE_INFINITY },
    ])("throws a RangeError for %o", async (options) => {
        await expect(
            withFileLock({ path: at("a"), run: async () => 1, ...options }),
        ).rejects.toThrow(RangeError);
    });
});
