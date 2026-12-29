import { execFile } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { sleep } from "@sgx4u/async";
import type { KillProcessTreeResultType } from "../kill-process-tree/kill-process-tree.type.js";
import { toSystemPath } from "./environment.util.js";

/** How long processes may take to end after they were forced. */
const forcedWait = 1000;
const pollDelay = 50;

/** One process of the system's list. */
export type ProcessEntryType = {
    parentId: number;
    /** A zombie has ended and only waits to be collected. */
    isEnded: boolean;
    /** Tells a process from a later one with the same id. */
    startedAt: string;
};

/** Every process of the system, by id. */
type ProcessTableType = Map<number, ProcessEntryType>;

/** Stops a process and everything it started. */
export async function stopProcessTree({
    processId,
    gracePeriod,
}: {
    processId: number;
    gracePeriod: number;
}): Promise<KillProcessTreeResultType> {
    if (processId > 2_147_483_647) {
        return { success: false, reason: "notFound" };
    }

    return process.platform === "win32"
        ? stopWindowsTree(processId)
        : stopPosixTree(processId, gracePeriod);
}

/** Reads `/proc/<id>/stat`. The name, between brackets, may hold anything. */
export function parseProcessStat(text: string): ProcessEntryType {
    const fields = text.slice(text.lastIndexOf(")") + 2).split(" ");

    return {
        parentId: Number(fields[1]),
        isEnded: fields[0] === "Z" || fields[0] === "X",
        startedAt: fields[19] as string,
    };
}

/** Reads the output of `ps -A -o pid=,ppid=,stat=,lstart=`. */
export function parseProcessList(text: string): ProcessTableType {
    const table: ProcessTableType = new Map();
    for (const line of text.split("\n")) {
        const match = /^(\d+)\s+(\d+)\s+(\S+)\s+(\S.*)$/.exec(line.trim());
        if (match === null) continue;
        const [, id, parentId, state, startedAt] = match as unknown as string[];
        table.set(Number(id), {
            parentId: Number(parentId),
            isEnded: (state as string).startsWith("Z"),
            startedAt: startedAt as string,
        });
    }

    return table;
}

/** Forces the tree with `taskkill`, which has no gentle way for a tree. */
async function stopWindowsTree(
    processId: number,
): Promise<KillProcessTreeResultType> {
    const exitCode = await new Promise<number>((resolve, reject) => {
        execFile(
            toSystemPath("taskkill.exe"),
            ["/PID", String(processId), "/T", "/F"],
            { windowsHide: true },
            (error) => {
                if (error === null) resolve(0);
                else if (typeof error.code === "number") resolve(error.code);
                else reject(error);
            },
        );
    });
    if (exitCode === 128) return { success: false, reason: "notFound" };

    // `taskkill` asks for the end and does not wait for it.
    const deadline = performance.now() + forcedWait;
    do {
        try {
            process.kill(processId, 0);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ESRCH") {
                return { success: true };
            }
            if (exitCode !== 0) {
                return { success: false, reason: "notPermitted" };
            }
        }

        await sleep(pollDelay);
    } while (performance.now() < deadline);

    return { success: false, reason: "stillRunning" };
}

/** Asks the tree of one snapshot to end, then forces what is left of it. */
async function stopPosixTree(
    processId: number,
    gracePeriod: number,
): Promise<KillProcessTreeResultType> {
    const table = await readProcessTable();
    const tree = collectTree(table, [processId]);
    if (tree.size === 0) return { success: false, reason: "notFound" };

    const denied = new Set<number>();
    signalProcesses(tree, "SIGTERM", denied);
    if (denied.size === tree.size) {
        return { success: false, reason: "notPermitted" };
    }

    const afterAsking = await waitForEnd(tree, gracePeriod);
    if (afterAsking.survivors.length === 0) return { success: true };

    const rest = collectTree(afterAsking.table, afterAsking.survivors);
    signalProcesses(rest, "SIGKILL", denied);
    const { survivors } = await waitForEnd(rest, forcedWait);
    if (survivors.length === 0) return { success: true };

    return {
        success: false,
        reason: survivors.some((id) => denied.has(id))
            ? "notPermitted"
            : "stillRunning",
    };
}

/** Reads the process list: from `/proc` on Linux, from `ps` elsewhere. */
async function readProcessTable(): Promise<ProcessTableType> {
    if (process.platform !== "linux") {
        return new Promise((resolve, reject) => {
            execFile(
                "/bin/ps",
                ["-A", "-o", "pid=,ppid=,stat=,lstart="],
                {
                    env: { ...process.env, LC_ALL: "C" },
                    maxBuffer: 67_108_864,
                },
                (error, stdout) => {
                    if (error === null) resolve(parseProcessList(stdout));
                    else reject(error);
                },
            );
        });
    }

    const table: ProcessTableType = new Map();
    for (const name of readdirSync("/proc")) {
        if (!/^\d+$/.test(name)) continue;
        try {
            const text = readFileSync(`/proc/${name}/stat`, "utf8");
            table.set(Number(name), parseProcessStat(text));
        } catch {
            // It ended while the list was read.
        }
    }

    return table;
}

/**
 * Lists the running processes of `roots` and their descendants, parents
 * first, with the start time of each.
 */
function collectTree(
    table: ProcessTableType,
    roots: readonly number[],
): Map<number, string> {
    const children = new Map<number, number[]>();
    for (const [id, { parentId }] of table) {
        const siblings = children.get(parentId);
        if (siblings === undefined) children.set(parentId, [id]);
        else siblings.push(id);
    }

    const tree = new Map<number, string>();
    const queue = [...roots];
    for (let index = 0; index < queue.length; index += 1) {
        const id = queue[index] as number;
        const entry = table.get(id);
        if (entry === undefined || entry.isEnded || tree.has(id)) continue;
        tree.set(id, entry.startedAt);
        for (const child of children.get(id) ?? []) queue.push(child);
    }

    return tree;
}

/** Sends a signal to each process, and notes those that may not be signalled. */
function signalProcesses(
    tree: ReadonlyMap<number, string>,
    signal: NodeJS.Signals,
    denied: Set<number>,
): void {
    for (const id of tree.keys()) {
        try {
            process.kill(id, signal);
        } catch (error) {
            // Any other error means that it has ended.
            if ((error as NodeJS.ErrnoException).code === "EPERM") {
                denied.add(id);
            }
        }
    }
}

/** Waits until the processes have ended, or `limit` milliseconds have passed. */
async function waitForEnd(
    tree: ReadonlyMap<number, string>,
    limit: number,
): Promise<{ table: ProcessTableType; survivors: number[] }> {
    const deadline = performance.now() + limit;
    for (;;) {
        const table = await readProcessTable();
        const survivors = [...tree.keys()].filter((id) => {
            const entry = table.get(id);

            return (
                entry !== undefined &&
                !entry.isEnded &&
                entry.startedAt === tree.get(id)
            );
        });
        const left = deadline - performance.now();
        if (survivors.length === 0 || left <= 0) return { table, survivors };
        await sleep(Math.min(pollDelay, left));
    }
}
