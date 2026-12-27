import { describe, expect, it } from "vitest";
import { flattenAggregateError } from "./flatten-aggregate-error.js";

describe("flattenAggregateError", () => {
    const first = new Error("a");
    const second = new Error("b");

    it("lists the errors of nested aggregates in order", () => {
        const inner = new AggregateError([second, "c"]);
        expect(
            flattenAggregateError(new AggregateError([first, inner])),
        ).toEqual([first, second, "c"]);
    });

    it("gives a value that is no aggregate as the only item", () => {
        expect(flattenAggregateError(first)).toEqual([first]);
        expect(flattenAggregateError("x")).toEqual(["x"]);
        const body = { errors: [{ message: "a" }] };
        expect(flattenAggregateError(body)).toEqual([body]);
        expect(flattenAggregateError(new AggregateError([]))).toEqual([]);
    });

    it("opens any error with a list of errors", () => {
        const error = Object.assign(new Error("x"), { errors: [first, "c"] });
        expect(flattenAggregateError(error)).toEqual([first, "c"]);
        const empty = Object.assign(new Error("x"), { errors: [] });
        expect(flattenAggregateError(empty)).toEqual([]);
    });

    it("opens each aggregate once, also in a cycle", () => {
        const loop = new AggregateError([first]);
        loop.errors.push(loop);
        expect(flattenAggregateError(loop)).toEqual([first]);
    });

    it("reads deep nesting", () => {
        let error: Error = first;
        for (let index = 0; index < 20_000; index += 1) {
            error = new AggregateError([error]);
        }
        expect(flattenAggregateError(error)).toEqual([first]);
    });
});
