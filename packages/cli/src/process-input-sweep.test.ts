import { describe, expect, it } from "vitest";
import * as processTopic from "./topics/process.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow. A call may only return or resolve, or
 * fail with the `RangeError` or `CommandError` it documents. Every argument is
 * frozen so a mutation fails too.
 *
 * No awkward text names a program that exists, and `killProcessTree` gets only
 * ids that no process can have, so the sweep stops nothing.
 *
 * A new export needs one entry in `calls`; the first test fails until it has
 * one.
 */

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
    "%PATH%",
    '"',
    "\\",
    "./",
];

const node = process.execPath;

/** The options a command is swept with, one awkward field at a time. */
const commandOptions: object[] = [
    { command: node, arguments: ["-e", ""] },
    ...awkwardTexts.map((text) => ({ command: text })),
    ...awkwardTexts.map((text) => ({
        command: "no-such-tool",
        arguments: [text],
        directory: text,
        environment: { [text || "EMPTY"]: text },
        input: text,
    })),
    { command: node, arguments: ["-e", ""], input: new Uint8Array() },
];

/** Freezes an argument and its lists and objects. */
function freeze<Value extends object>(value: Value): Value {
    for (const field of Object.values(value)) {
        if (typeof field === "object" && !ArrayBuffer.isView(field)) {
            freeze(field as object);
        }
    }
    return Object.freeze(value);
}

const calls: Record<string, () => Promise<void>> = {
    CommandError: async () => {
        const result = await processTopic.runCommand({ command: "" });
        for (const message of [undefined, ...awkwardTexts]) {
            const options = freeze({
                result,
                ...(message === undefined ? {} : { message }),
            });
            expect(() => new processTopic.CommandError(options)).not.toThrow();
        }
    },
    findCommand: async () => {
        for (const options of commandOptions) {
            await expect(
                processTopic.findCommand(
                    freeze(options) as { command: string },
                ),
            ).resolves.not.toBeNull();
        }
    },
    killProcessTree: async () => {
        for (const processId of [2_147_483_646, 2_147_483_648]) {
            await expect(
                processTopic.killProcessTree(freeze({ processId })),
            ).resolves.toEqual({ success: false, reason: "notFound" });
        }
        for (const processId of [0, -0, Number.NaN, Infinity]) {
            await expect(
                processTopic.killProcessTree(freeze({ processId })),
            ).rejects.toThrow(RangeError);
        }
    },
    onShutdown: async () => {
        const run = (): void => undefined;
        for (const timeout of [undefined, 0.5, 2_147_483_647]) {
            processTopic.onShutdown(
                freeze({
                    run,
                    signals: ["SIGINT", "SIGINT"] as NodeJS.Signals[],
                    ...(timeout === undefined ? {} : { timeout }),
                }),
            )();
        }
        for (const timeout of [0, -0, Number.NaN, Infinity]) {
            expect(() =>
                processTopic.onShutdown(freeze({ run, timeout })),
            ).toThrow(RangeError);
        }
        processTopic.onShutdown(freeze({ run, signals: [] }))();
    },
    runCommand: async () => {
        for (const options of commandOptions) {
            await expect(
                processTopic.runCommand(freeze(options) as { command: string }),
            ).resolves.toHaveProperty("success");
        }
    },
    streamCommandLines: async () => {
        for (const options of commandOptions) {
            const lines = processTopic.streamCommandLines(
                freeze(options) as { command: string },
            );
            try {
                await lines.next();
                await lines.return();
            } catch (error) {
                expect(error).toBeInstanceOf(processTopic.CommandError);
            }
        }
    },
};

describe("input sweep", () => {
    it("has one call for every export", () => {
        expect(Object.keys(calls).sort()).toEqual(
            Object.keys(processTopic).sort(),
        );
    });

    it.each(Object.keys(calls))(
        "%s answers every awkward value",
        async (name) => {
            await calls[name]!();
        },
        30_000,
    );
});
