import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { describe, expect, it } from "vitest";
import { killProcessTree } from "../index.js";

const node = process.execPath;
const isWindows = process.platform === "win32";

/** Starts a script and waits for its first line. */
async function start(
    script: string,
): Promise<{ child: ChildProcess; line: string }> {
    const child = spawn(node, ["-e", script], {
        stdio: ["ignore", "pipe", "ignore"],
    });
    const [chunk] = (await once(child.stdout!, "data")) as [Buffer];
    return { child, line: chunk.toString().trim() };
}

/** Whether a process with the id still runs. */
function isAlive(processId: number): boolean {
    try {
        process.kill(processId, 0);
        return true;
    } catch {
        return false;
    }
}

describe("killProcessTree", () => {
    it("stops a process and its grandchildren", async () => {
        const { child, line } = await start(`
            const { spawn } = require("child_process");
            const middle = spawn(process.execPath, ["-e",
                "const c = require('child_process').spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' }); console.log(c.pid); setInterval(() => {}, 1000)"],
                { stdio: ["ignore", "pipe", "ignore"] });
            middle.stdout.once("data", (pid) =>
                console.log(middle.pid + " " + String(pid).trim()));
            setInterval(() => {}, 1000);
        `);
        const ids = [child.pid!, ...line.split(" ").map(Number)];
        expect(ids.every(isAlive)).toBe(true);

        await expect(
            killProcessTree({ processId: child.pid! }),
        ).resolves.toStrictEqual({ success: true });
        for (let tries = 0; tries < 100 && ids.some(isAlive); tries += 1) {
            await delay(20);
        }
        expect(ids.filter(isAlive)).toEqual([]);
    });

    it.skipIf(isWindows)("forces a process that ignores SIGTERM", async () => {
        const { child } = await start(
            "process.on('SIGTERM', () => {}); console.log('ready'); setInterval(() => {}, 1000)",
        );
        const closed = once(child, "exit");

        await expect(
            killProcessTree({ processId: child.pid!, gracePeriod: 200 }),
        ).resolves.toStrictEqual({ success: true });
        await expect(closed).resolves.toEqual([null, "SIGKILL"]);
    });

    it("says that no process has the id", async () => {
        await expect(
            killProcessTree({ processId: 2_147_483_646 }),
        ).resolves.toStrictEqual({ success: false, reason: "notFound" });
        await expect(
            killProcessTree({ processId: 2 ** 40 }),
        ).resolves.toStrictEqual({ success: false, reason: "notFound" });
    });

    it.each([0, 1, -5, 1.5, Number.NaN, process.pid])(
        "rejects processId %d",
        async (processId) => {
            await expect(killProcessTree({ processId })).rejects.toThrow(
                new RangeError(
                    `killProcessTree: processId must be an integer above 1 and not this process, received ${processId}`,
                ),
            );
        },
    );

    it("rejects a gracePeriod out of range", async () => {
        await expect(
            killProcessTree({ processId: 2_147_483_646, gracePeriod: -1 }),
        ).rejects.toThrow(RangeError);
    });
});
