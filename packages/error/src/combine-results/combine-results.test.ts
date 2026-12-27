import { describe, expect, expectTypeOf, it } from "vitest";
import type { ResultType } from "../types/result.type.js";
import { attemptAsync } from "../attempt-async/attempt-async.js";
import { combineResults } from "./combine-results.js";

describe("combineResults", () => {
    const user = { ok: true, value: "ann" } as ResultType<string>;
    const age = { ok: true, value: 30 } as ResultType<number>;
    const failed = { ok: false, error: "no name" } as ResultType<
        string,
        string
    >;
    const also = { ok: false, error: "no age" } as ResultType<number, string>;

    it("keeps the values and their types in place", () => {
        const result = combineResults([user, age]);
        expect(result).toEqual({ ok: true, value: ["ann", 30] });
        if (result.ok)
            expectTypeOf(result.value).toEqualTypeOf<[string, number]>();
    });

    it("keeps the types in place for results that are awaited inline", async () => {
        const result = combineResults({
            results: await Promise.all([
                attemptAsync(Promise.resolve("ann")),
                attemptAsync(Promise.resolve(30)),
            ]),
        });
        expect(result).toEqual({ ok: true, value: ["ann", 30] });
        if (result.ok)
            expectTypeOf(result.value).toEqualTypeOf<[string, number]>();
    });

    it("refuses a missing result at compile time", () => {
        // @ts-expect-error A result cannot be `undefined`.
        expect(() => combineResults([undefined])).toThrow(TypeError);
    });

    it("keeps a list a list", () => {
        const result = combineResults([1, 2].map(() => age));
        if (result.ok) expectTypeOf(result.value).toEqualTypeOf<number[]>();
        expect(result).toEqual({ ok: true, value: [30, 30] });
    });

    it("gives the first error", () => {
        expect(combineResults([user, failed, also])).toEqual({
            ok: false,
            error: "no name",
        });
        expect(combineResults({ results: [also, failed] })).toEqual({
            ok: false,
            error: "no age",
        });
    });

    it("collects every error when asked", () => {
        expect(
            combineResults({
                results: [failed, age, also],
                isCollectingErrors: true,
            }),
        ).toEqual({ ok: false, error: ["no name", "no age"] });
        expect(
            combineResults({ results: [age], isCollectingErrors: true }),
        ).toEqual({ ok: true, value: [30] });
    });

    it("succeeds with no results", () => {
        expect(combineResults([])).toEqual({ ok: true, value: [] });
    });

    it("gives the type of the errors the results can hold", () => {
        const first = combineResults([failed, age]);
        if (!first.ok)
            expectTypeOf(first.error).toEqualTypeOf<string | Error>();

        const safe = combineResults([{ ok: true, value: 1 }]);
        expect(safe).toEqual({ ok: true, value: [1] });
        if (!safe.ok) expectTypeOf(safe.error).toBeNever();
    });

    it("takes a flag that is known only at run time", () => {
        const isCollectingErrors = [failed].length > 0;
        const result = combineResults({
            results: [failed, also],
            isCollectingErrors,
        });
        expect(result).toEqual({ ok: false, error: ["no name", "no age"] });
        if (!result.ok)
            expectTypeOf(result.error).toEqualTypeOf<string | string[]>();
    });
});
