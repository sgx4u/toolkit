import { describe, expect, it } from "vitest";
import { findCommand, runCommand, streamCommandLines } from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at these sizes, so the limit tells that
 * apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 10_000;
const node = process.execPath;

/** Runs a Node script and fails when the call takes too long. */
async function timed<Value>(run: () => Promise<Value>): Promise<Value> {
    const started = performance.now();
    const value = await run();
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
    return value;
}

/** A script that writes `piece` repeated `size` times, `count` times over. */
function writes(piece: string, size: number, count: number): string[] {
    return [
        "-e",
        `const piece = ${JSON.stringify(piece)}.repeat(${size});
         let left = ${count};
         const write = () => { while (left-- > 0) if (!process.stdout.write(piece)) return process.stdout.once("drain", write); };
         write();`,
    ];
}

describe("hostile input", () => {
    it.each([
        ["one endless line", "x", 65_536, 3000],
        ["multi-byte characters", "€", 20_000, 2000],
        ["many tiny writes", "a", 1, 100_000],
    ])(
        "keeps the output of %s bounded and in time",
        async (_name, piece, size, count) => {
            const result = await timed(() =>
                runCommand({
                    command: node,
                    arguments: writes(piece, size, count),
                    maximumOutputSize: 1000,
                }),
            );

            expect(result.stdout.length).toBeLessThan(1100);
            expect(result.success).toBe(true);
        },
        30_000,
    );

    it.each([["\n"], ["\r"], ["\r\n"], ["a\n"]])(
        "reads many lines of %j in time",
        async (piece) => {
            const count = await timed(async () => {
                let lines = 0;
                for await (const _line of streamCommandLines({
                    command: node,
                    arguments: writes(piece, 1000, 100),
                })) {
                    lines += 1;
                }
                return lines;
            });

            expect(count).toBe(100_000);
        },
        30_000,
    );

    it("finds nothing on a very long PATH in time", async () => {
        const environment = { PATH: "a;:".repeat(2000) };

        await expect(
            timed(() => findCommand({ command: "x", environment })),
        ).resolves.toBeUndefined();
    });
});
