import { describe, expect, it } from "vitest";
import { assertOptionsContract } from "../index.js";

function describeValue(value: unknown): string {
    if (Array.isArray(value)) return `an array of length ${value.length}`;
    if (typeof value === "string") return JSON.stringify(value);
    if (typeof value === "function") return `a function named ${value.name}`;
    return String(value);
}

function rejectNonObject(value: unknown): void {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
        throw new TypeError(
            `read: expected "options" to be an object, but received ${describeValue(value)}.`,
        );
    }
}

const name = "read";
const parameter = "options";

describe("assertOptionsContract", () => {
    it("accepts a function that throws the shared error", async () => {
        await expect(
            assertOptionsContract([{ name, parameter, call: rejectNonObject }]),
        ).resolves.toBeUndefined();
    });

    it("accepts an async function that rejects with the shared error", async () => {
        const call = async (value: unknown): Promise<void> => {
            await Promise.resolve();
            rejectNonObject(value);
        };
        await expect(
            assertOptionsContract([{ name, parameter, call }]),
        ).resolves.toBeUndefined();
    });

    it.each([
        {
            gap: "arrays",
            accepts: Array.isArray,
            label: "an array of length 0",
        },
        {
            gap: "null",
            accepts: (value: unknown) => value === null,
            label: "null",
        },
        {
            gap: "strings",
            accepts: (value: unknown) => typeof value === "string",
            label: '""',
        },
        {
            gap: "numbers",
            accepts: (value: unknown) => typeof value === "number",
            label: "0",
        },
        {
            gap: "functions",
            accepts: (value: unknown) => typeof value === "function",
            label: "a function named parse",
        },
    ])("fails for a function that accepts $gap", async ({ accepts, label }) => {
        const call = (value: unknown): void => {
            if (!accepts(value)) rejectNonObject(value);
        };
        await expect(
            assertOptionsContract([{ name, parameter, call }]),
        ).rejects.toThrow(
            `read must reject ${label} with TypeError 'read: expected "options" to be an object, but received ${label}.', but it accepted the value.`,
        );
    });

    it("fails for another error class or another text", async () => {
        const outcomes: unknown[] = [
            new RangeError(
                'read: expected "options" to be an object, but received an array of length 0.',
            ),
            new TypeError("read: wrong options."),
        ];
        for (const outcome of outcomes) {
            const call = (): never => {
                throw outcome;
            };
            await expect(
                assertOptionsContract([{ name, parameter, call }]),
            ).rejects.toThrow(`but it threw '${String(outcome)}'.`);
        }
    });

    it("checks every function in the list", async () => {
        await expect(
            assertOptionsContract([
                { name, parameter, call: rejectNonObject },
                { name: "write", parameter, call: () => undefined },
            ]),
        ).rejects.toThrow("write must reject");
    });

    it("throws for an empty list", async () => {
        await expect(assertOptionsContract([])).rejects.toThrow(RangeError);
    });
});
