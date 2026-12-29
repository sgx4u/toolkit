import { setTimeout as delay } from "node:timers/promises";
import { describe, expect, it } from "vitest";
import { CommandError, streamCommandLines } from "../index.js";
import type { CommandLineType } from "../index.js";

const node = process.execPath;

/** Runs a script and collects its lines and the error that ended them. */
async function collect(
    script: string,
    options: Partial<Parameters<typeof streamCommandLines>[0]> = {},
): Promise<{ lines: CommandLineType[]; error: unknown }> {
    const lines: CommandLineType[] = [];
    try {
        for await (const line of streamCommandLines({
            command: node,
            arguments: ["-e", script],
            ...options,
        })) {
            lines.push(line);
        }
    } catch (error) {
        return { lines, error };
    }
    return { lines, error: undefined };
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

const endless = "setInterval(() => {}, 1000)";

describe("streamCommandLines", () => {
    it("gives the lines of standard output", async () => {
        await expect(collect("console.log('a\\nb')")).resolves.toEqual({
            lines: [
                { source: "stdout", text: "a" },
                { source: "stdout", text: "b" },
            ],
            error: undefined,
        });
    });

    it("joins a break and a character split across chunks", async () => {
        const { lines } = await collect(`
            const parts = [[97, 13], [10, 98, 0xe2], [0x82, 0xac, 13, 99]];
            const write = () => {
                process.stdout.write(Buffer.from(parts.shift()));
                if (parts.length > 0) setTimeout(write, 50);
            };
            write();
        `);

        expect(lines.map((line) => line.text)).toEqual(["a", "b€", "c"]);
    });

    it("names the source of each line", async () => {
        const { lines } = await collect("console.log('o'); console.error('e')");

        expect(lines).toContainEqual({ source: "stdout", text: "o" });
        expect(lines).toContainEqual({ source: "stderr", text: "e" });
    });

    it("throws after the last line when the program fails", async () => {
        const { lines, error } = await collect(
            "console.log('last'); console.error('why'); process.exitCode = 3",
        );

        expect(lines).toHaveLength(2);
        expect(error).toBeInstanceOf(CommandError);
        expect((error as CommandError).name).toBe("CommandError");
        expect((error as CommandError).result).toMatchObject({
            reason: "exitCode",
            exitCode: 3,
            stdout: "last\n",
            stderr: "why\n",
        });
    });

    it("throws for a command that cannot start", async () => {
        const { error } = await collect("", { command: "no-such-tool" });

        expect((error as CommandError).message).toBe(
            "Command not found: no-such-tool",
        );
    });

    it("gives every line to a slow reader", async () => {
        const lines = streamCommandLines({
            command: node,
            arguments: [
                "-e",
                "for (let i = 0; i < 20000; i++) console.log('x'.repeat(100))",
            ],
        });
        let count = 0;
        for await (const _line of lines) {
            if (count === 0) await delay(1500);
            count += 1;
        }

        expect(count).toBe(20_000);
    });

    it("counts the open-pipe wait only while the reader waits", async () => {
        const script = `
            require("child_process").spawn(process.execPath,
                ["-e", "setTimeout(() => {}, 6000)"],
                { detached: true, stdio: ["ignore", "inherit", "inherit"] }).unref();
            console.log("a\\nb");
        `;
        const lines: string[] = [];
        let error: unknown;
        const started = performance.now();
        try {
            for await (const line of streamCommandLines({
                command: node,
                arguments: ["-e", script],
            })) {
                lines.push(line.text);
                await delay(700);
            }
        } catch (thrown) {
            error = thrown;
        }

        expect(lines).toEqual(["a", "b"]);
        expect(performance.now() - started).toBeGreaterThan(2000);
        expect(performance.now() - started).toBeLessThan(5500);
        expect((error as CommandError).message).toBe(
            `Command output is incomplete: ${node}`,
        );
        expect((error as CommandError).result).toMatchObject({
            success: true,
            isOutputComplete: false,
        });
    });

    it("stops the program before an early break returns", async () => {
        let processId = 0;
        for await (const line of streamCommandLines({
            command: node,
            arguments: ["-e", `console.log(process.pid); ${endless}`],
        })) {
            processId = Number(line.text);
            break;
        }

        expect(processId).toBeGreaterThan(1);
        expect(isAlive(processId)).toBe(false);
    });

    // Windows forces a program to end, so none writes while it ends there.
    it.skipIf(process.platform === "win32")(
        "reads what a program writes while an early break stops it",
        async () => {
            const startedAt = performance.now();
            for await (const line of streamCommandLines({
                command: node,
                arguments: [
                    "-e",
                    `let left = 4000;
                    const write = () => {
                        while (left-- > 0) {
                            if (!process.stdout.write("x".repeat(999) + "\\n")) return process.stdout.once("drain", write);
                        }
                        process.exit(0);
                    };
                    process.on("SIGTERM", write);
                    console.log("ready"); ${endless}`,
                ],
            })) {
                expect(line.text).toBe("ready");
                break;
            }

            // A program that cannot write is forced after `killGracePeriod`.
            expect(performance.now() - startedAt).toBeLessThan(4000);
        },
    );

    it("stops the program when the reader throws", async () => {
        let processId = 0;
        const read = async (): Promise<void> => {
            for await (const line of streamCommandLines({
                command: node,
                arguments: ["-e", `console.log(process.pid); ${endless}`],
            })) {
                processId = Number(line.text);
                throw new Error("reader failed");
            }
        };

        await expect(read()).rejects.toThrow("reader failed");
        expect(isAlive(processId)).toBe(false);
    });

    it("stops the program at a line that is too long", async () => {
        const { lines, error } = await collect(
            `console.log(process.pid); process.stdout.write('12345678\\n123456789'); ${endless}`,
            { maximumLineLength: 8 },
        );

        expect(lines.map((line) => line.text).slice(1)).toEqual(["12345678"]);
        expect(error).toEqual(
            new Error(
                "streamCommandLines: a line is longer than maximumLineLength, 8",
            ),
        );
        expect(error).not.toBeInstanceOf(CommandError);
        expect(isAlive(Number(lines[0]!.text))).toBe(false);
    });

    it("stops an endless line", async () => {
        const { lines, error } = await collect(
            "const b = 'x'.repeat(65536); const write = () => process.stdout.write(b, write); write()",
        );

        expect(lines).toEqual([]);
        expect((error as Error).message).toContain("1000000");
    });

    it("gives the reason of an abort as the cause", async () => {
        const controller = new AbortController();
        const reason = new Error("enough");
        let error: unknown;
        try {
            for await (const _line of streamCommandLines({
                command: node,
                arguments: ["-e", `console.log('a'); ${endless}`],
                signal: controller.signal,
            })) {
                controller.abort(reason);
            }
        } catch (thrown) {
            error = thrown;
        }

        expect((error as CommandError).cause).toBe(reason);
        expect((error as CommandError).result).toMatchObject({
            reason: "aborted",
        });
    });

    it("throws at the time limit", async () => {
        const { error } = await collect(endless, { timeout: 500 });

        expect((error as CommandError).result).toMatchObject({
            reason: "timeout",
        });
    });

    it("starts nothing before the first read", async () => {
        const lines = streamCommandLines({ command: "no-such-tool" });

        await expect(lines.return()).resolves.toEqual({
            done: true,
            value: undefined,
        });
    });

    it.each([0, -1, 1.5])("rejects maximumLineLength %d", async (value) => {
        const { error } = await collect("", { maximumLineLength: value });

        expect(error).toEqual(
            new RangeError(
                `streamCommandLines: maximumLineLength must be a positive integer, received ${value}`,
            ),
        );
    });

    it("names itself in a RangeError of a limit", async () => {
        const { error } = await collect("", { timeout: 0 });

        expect((error as Error).message).toMatch(
            /^streamCommandLines: timeout/,
        );
    });
});
