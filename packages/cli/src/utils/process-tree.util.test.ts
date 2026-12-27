import { execFile } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    parseProcessList,
    parseProcessStat,
    stopProcessTree,
} from "./process-tree.util.js";

vi.mock("node:child_process", () => ({ execFile: vi.fn() }));
vi.mock("node:fs", () => ({ readdirSync: vi.fn(), readFileSync: vi.fn() }));

/** One simulated process: parent, state, start time and how it takes a signal. */
type FakeType = {
    parentId: number;
    state?: string;
    startedAt?: string;
    ignoresTerm?: boolean;
    ignoresKill?: boolean;
    isDenied?: boolean;
};

const processes = new Map<number, FakeType>();
const signals: [number, unknown][] = [];
const platform = process.platform;

/** The text of `/proc/<id>/stat` for one process. */
function toStat(id: number, fake: FakeType): string {
    const fields = [fake.state ?? "S", fake.parentId];
    while (fields.length < 19) fields.push(0);
    fields.push(fake.startedAt ?? "100", 0);
    return `${id} (a) b (c) ${fields.join(" ")}\n`;
}

/** Ends a process as the signal does, and hands its children to id 1. */
function end(id: number): void {
    processes.delete(id);
    for (const fake of processes.values()) {
        if (fake.parentId === id) fake.parentId = 1;
    }
}

beforeEach(() => {
    processes.clear();
    signals.length = 0;
    Object.defineProperty(process, "platform", { value: "linux" });
    vi.mocked(readdirSync).mockImplementation(
        () => ["self", ...[...processes.keys()].map(String), "99"] as never,
    );
    vi.mocked(readFileSync).mockImplementation((file) => {
        const id = Number(String(file).split("/")[2]);
        const fake = processes.get(id);
        if (fake === undefined) throw new Error("ENOENT");
        return toStat(id, fake);
    });
    vi.spyOn(process, "kill").mockImplementation((id, signal) => {
        signals.push([id, signal]);
        const fake = processes.get(id);
        const code = fake === undefined ? "ESRCH" : "EPERM";
        if (fake === undefined || fake.isDenied === true) {
            throw Object.assign(new Error(code), { code });
        }
        const isIgnored =
            signal === "SIGTERM" ? fake.ignoresTerm : fake.ignoresKill;
        if (isIgnored !== true) end(id);
        return true;
    });
});
afterEach(() => {
    Object.defineProperty(process, "platform", { value: platform });
    vi.restoreAllMocks();
});

const stop = (gracePeriod = 0) =>
    stopProcessTree({ processId: 10, gracePeriod });

describe("parseProcessStat", () => {
    it("reads past a name with spaces and brackets", () => {
        expect(
            parseProcessStat(toStat(5, { parentId: 4, startedAt: "77" })),
        ).toEqual({ parentId: 4, isEnded: false, startedAt: "77" });
        expect(
            parseProcessStat(toStat(5, { parentId: 4, state: "Z" })).isEnded,
        ).toBe(true);
    });
});

describe("parseProcessList", () => {
    it("reads the columns of ps", () => {
        const table = parseProcessList(
            "    1     0 Ss   Thu Dec 24 10:00:00 2026\n  12     1 Z    Thu Dec 24 10:00:01 2026\n\n",
        );

        expect([...table]).toEqual([
            [
                1,
                {
                    parentId: 0,
                    isEnded: false,
                    startedAt: "Thu Dec 24 10:00:00 2026",
                },
            ],
            [
                12,
                {
                    parentId: 1,
                    isEnded: true,
                    startedAt: "Thu Dec 24 10:00:01 2026",
                },
            ],
        ]);
    });
});

describe("stopProcessTree with a process table", () => {
    it("asks parents first and leaves other processes alone", async () => {
        processes.set(12, { parentId: 11 });
        processes.set(11, { parentId: 10 });
        processes.set(10, { parentId: 1 });
        processes.set(13, { parentId: 10, state: "Z" });
        processes.set(20, { parentId: 1 });

        await expect(stop()).resolves.toEqual({ success: true });
        expect(signals).toEqual([
            [10, "SIGTERM"],
            [11, "SIGTERM"],
            [12, "SIGTERM"],
        ]);
    });

    it("says notFound for a zombie", async () => {
        processes.set(10, { parentId: 1, state: "Z" });

        await expect(stop()).resolves.toEqual({
            success: false,
            reason: "notFound",
        });
    });

    it("forces survivors and their new children", async () => {
        processes.set(10, { parentId: 1, ignoresTerm: true });
        const kill = vi.mocked(process.kill).getMockImplementation()!;
        vi.mocked(process.kill).mockImplementation((id, signal) => {
            const result = kill(id, signal);
            if (signal === "SIGTERM") processes.set(30, { parentId: 10 });
            return result;
        });

        await expect(stop(60)).resolves.toEqual({ success: true });
        expect(signals.filter(([, signal]) => signal === "SIGKILL")).toEqual([
            [10, "SIGKILL"],
            [30, "SIGKILL"],
        ]);
    });

    it("does not force a new process with a reused id", async () => {
        processes.set(10, { parentId: 1, ignoresTerm: true });
        vi.mocked(process.kill).mockImplementation((id, signal) => {
            signals.push([id, signal]);
            processes.set(10, { parentId: 1, startedAt: "200" });
            return true;
        });

        await expect(stop()).resolves.toEqual({ success: true });
        expect(signals).toEqual([[10, "SIGTERM"]]);
    });

    it("says notPermitted when nothing may be signalled", async () => {
        processes.set(10, { parentId: 1, isDenied: true });

        await expect(stop(5000)).resolves.toEqual({
            success: false,
            reason: "notPermitted",
        });
    });

    it("says notPermitted for a denied process that stays", async () => {
        processes.set(10, { parentId: 1 });
        processes.set(11, { parentId: 10, isDenied: true });

        await expect(stop()).resolves.toEqual({
            success: false,
            reason: "notPermitted",
        });
    });

    it("says stillRunning for a process that cannot be forced", async () => {
        processes.set(10, {
            parentId: 1,
            ignoresTerm: true,
            ignoresKill: true,
        });

        await expect(stop()).resolves.toEqual({
            success: false,
            reason: "stillRunning",
        });
    });

    it("reads ps on other systems", async () => {
        Object.defineProperty(process, "platform", { value: "darwin" });
        processes.set(10, { parentId: 1 });
        vi.mocked(execFile).mockImplementation(((
            _file: string,
            _arguments: string[],
            _options: object,
            done: (error: Error | null, stdout: string) => void,
        ) => {
            const lines = [...processes].map(
                ([id, { parentId }]) => `${id} ${parentId} S Thu Dec 24 2026`,
            );
            done(null, lines.join("\n"));
        }) as never);

        await expect(stop()).resolves.toEqual({ success: true });
        // Not through `PATH`, which need not hold the system folders.
        expect(vi.mocked(execFile).mock.lastCall?.[0]).toBe("/bin/ps");
    });

    it("rejects when ps cannot run", async () => {
        Object.defineProperty(process, "platform", { value: "darwin" });
        vi.mocked(execFile).mockImplementation(((...parameters: unknown[]) => {
            (parameters[3] as (error: Error) => void)(new Error("no ps"));
        }) as never);

        await expect(stop()).rejects.toThrow("no ps");
    });

    it.each([
        [128, "ESRCH", { success: false, reason: "notFound" }],
        [0, "ESRCH", { success: true }],
        [1, "ESRCH", { success: true }],
        [1, "EPERM", { success: false, reason: "notPermitted" }],
        [0, undefined, { success: false, reason: "stillRunning" }],
    ])(
        "reads taskkill exit code %d with %s",
        async (exitCode, probe, expected) => {
            Object.defineProperty(process, "platform", { value: "win32" });
            vi.mocked(execFile).mockImplementation(((
                ...parameters: unknown[]
            ) => {
                (parameters[3] as (error: object | null) => void)(
                    exitCode === 0 ? null : { code: exitCode },
                );
            }) as never);
            vi.mocked(process.kill).mockImplementation(() => {
                if (probe === undefined) return true;
                throw Object.assign(new Error(probe), { code: probe });
            });

            await expect(stop()).resolves.toEqual(expected);
        },
    );
});
