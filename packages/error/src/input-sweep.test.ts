import { describe, expect, it } from "vitest";
import * as errorPackage from "./index.js";

/**
 * The input sweep: every export is called with awkward values its types allow.
 * A call may only return, or throw what the function documents. Some objects are
 * frozen, so a mutation of those fails too.
 */

const revoked = Proxy.revocable({}, {});
revoked.revoke();

const cycle: Record<string, unknown> = { name: "Error", message: "x" };
cycle.cause = cycle;
cycle.errors = [cycle];

const awkwardValues: unknown[] = [
    undefined,
    null,
    true,
    0,
    Number.NaN,
    10n,
    Symbol("s"),
    "",
    "\uD800",
    "x".repeat(10_000),
    () => 1,
    Object.create(null),
    Object.freeze({ name: "Error", message: "x", errors: 1, cause: 2 }),
    cycle,
    revoked.proxy,
    Object.freeze([]),
    new Date(Number.NaN),
    new Map(),
    Object.freeze(new Error("x")),
    Object.freeze(new AggregateError([undefined], "")),
    Object.freeze({
        get message(): never {
            throw new Error("getter");
        },
    }),
];

/** Whether what was thrown is an error whose message starts with a text. */
function startsWith(thrown: unknown, text: string): boolean {
    return (
        thrown instanceof Error &&
        thrown.constructor === Error &&
        thrown.message.startsWith(text)
    );
}

/**
 * How each export is called with one awkward value, and whether what it threw
 * is what it documents. Without `isDocumented` it may throw nothing.
 */
const calls: Record<
    string,
    {
        call: (value: unknown) => unknown;
        isDocumented?: (thrown: unknown, value: unknown) => boolean;
    }
> = {
    assertNever: {
        call: (value) => errorPackage.assertNever(value as never),
        isDocumented: (thrown) => startsWith(thrown, "Unexpected value: "),
    },
    attempt: {
        call: (value) =>
            errorPackage.attempt(() => {
                throw value;
            }),
    },
    attemptAsync: {
        call: (value) =>
            errorPackage.attemptAsync(() => {
                throw value;
            }),
    },
    combineResults: {
        call: (value) =>
            errorPackage.combineResults([{ ok: false, error: value }]),
    },
    createErrorClass: {
        call: (value) => {
            const Made = errorPackage.createErrorClass<unknown>({
                name: "Made",
                code: "M",
            });
            return Made.is(new Made("x", { details: value, cause: value }));
        },
    },
    deserializeError: { call: (value) => errorPackage.deserializeError(value) },
    ensure: {
        call: (value) => {
            // Not returned: `await` would look for a `then` on the value.
            errorPackage.ensure(value, "missing");
        },
        isDocumented: (thrown) => startsWith(thrown, "missing"),
    },
    findCause: {
        call: (value) =>
            errorPackage.findCause({ error: value, match: TypeError }),
    },
    flattenAggregateError: {
        call: (value) => errorPackage.flattenAggregateError(value),
    },
    formatError: {
        call: (value) =>
            errorPackage.formatError(value, { includeStack: true }),
    },
    getErrorCauses: { call: (value) => errorPackage.getErrorCauses(value) },
    getErrorMessage: { call: (value) => errorPackage.getErrorMessage(value) },
    invariant: {
        call: (value) => {
            errorPackage.invariant(value, "false");
        },
        isDocumented: (thrown) => startsWith(thrown, "false"),
    },
    isErrorWithCode: { call: (value) => errorPackage.isErrorWithCode(value) },
    serializeError: { call: (value) => errorPackage.serializeError(value) },
    toError: { call: (value) => errorPackage.toError(value) },
    unwrap: {
        call: (value) => errorPackage.unwrap({ ok: false, error: value }),
        isDocumented: (thrown, value) => Object.is(thrown, value),
    },
};

describe("input sweep", () => {
    it("has a call for every export", () => {
        expect(Object.keys(calls).sort()).toEqual(
            Object.keys(errorPackage).sort(),
        );
    });

    it.each(Object.entries(calls))(
        "%s handles awkward input",
        async (_, { call, isDocumented }) => {
            for (const value of awkwardValues) {
                try {
                    await call(value);
                } catch (error) {
                    if (!isDocumented?.(error, value)) throw error;
                }
            }
        },
    );
});
