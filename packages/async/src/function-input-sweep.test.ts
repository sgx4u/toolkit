import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as functionPackage from "./topics/function.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward numbers its types allow. A call may only return, or say with a
 * `RangeError` of the package which number it cannot use. A function that is
 * returned is called once and then flushed. Every argument is frozen, so a
 * mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    collectCalls: { run: () => 1, wait: 1, maximumSize: 2 },
    debounce: { run: () => 1, wait: 1, maximumWait: 5 },
    debounceAsync: { run: async () => 1, wait: 1, maximumWait: 5 },
    debounceByKey: {
        run: () => 1,
        getKey: (key: unknown) => key,
        wait: 1,
        maximumWait: 5,
    },
    memoize: (value: unknown) => value,
    memoizeLatest: (value: unknown) => value,
    once: () => 1,
    pipe: 1,
    pipeAsync: 1,
    throttle: { run: () => 1, interval: 1 },
    throttleByAnimationFrame: () => 1,
};

const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

const functionNames = Object.entries(functionPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        async (name) => {
            const call = (
                functionPackage as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name])) {
                try {
                    await use(call(argument));
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                    expect((error as Error).message).toMatch(`${name}: `);
                }
            }
        },
    );
});

/** The ordinary argument, then it with each number replaced in turn. */
function listArguments(ordinary: unknown): unknown[] {
    if (typeof ordinary !== "object" || ordinary === null) return [ordinary];

    const changed = Object.entries(ordinary)
        .filter(([, value]) => typeof value === "number")
        .flatMap(([key]) =>
            awkwardNumbers.map((value) =>
                Object.freeze({ ...ordinary, [key]: value }),
            ),
        );

    return [Object.freeze(ordinary), ...changed];
}

/** Calls a returned function once and runs what waits. */
async function use(result: unknown): Promise<void> {
    if (typeof result !== "function") {
        await result;
        return;
    }

    const returned = result as ((argument: unknown) => unknown) & {
        flush?: () => unknown;
    };
    const value = returned(1);
    returned.flush?.();
    await value;
}
