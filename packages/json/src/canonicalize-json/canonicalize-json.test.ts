import { describe, expect, it } from "vitest";
import { canonicalizeJson } from "./canonicalize-json.js";

describe("canonicalizeJson", () => {
    it.each([
        [{ b: [2, 1], a: 1.0 }, '{"a":1,"b":[2,1]}'],
        [{ "€": 1, "1": 2, a: undefined }, '{"1":2,"€":1}'],
        [[1e21, -0, "é"], '[1e+21,0,"é"]'],
        [null, "null"],
        [{ at: new Date(0) }, '{"at":"1970-01-01T00:00:00.000Z"}'],
        [Number.NaN, undefined],
        [{ a: Number.POSITIVE_INFINITY }, undefined],
        [1n, undefined],
        [undefined, undefined],
        ["👍", '"👍"'],
        [{ a: "👍".slice(0, 1) }, undefined],
        [{ ["👍".slice(1)]: 1 }, undefined],
    ])("writes %#", (value, expected) => {
        expect(canonicalizeJson(value)).toBe(expected);
    });

    it("returns undefined for a cycle", () => {
        const value: Record<string, unknown> = {};
        value["self"] = value;

        expect(canonicalizeJson(value)).toBeUndefined();
    });
});

it("checks only text for a lone surrogate", () => {
    expect(canonicalizeJson({ a: "\u{1f600}", b: 1 })).toBe(
        '{"a":"\u{1f600}","b":1}',
    );
});

it("returns undefined for a value nested too deep to write", () => {
    let value: unknown = 1;
    for (let level = 0; level < 200_000; level += 1) value = [value];

    expect(canonicalizeJson(value)).toBeUndefined();
});
