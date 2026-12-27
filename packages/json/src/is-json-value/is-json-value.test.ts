import { describe, expect, it } from "vitest";
import { isJsonValue } from "./is-json-value.js";

describe("isJsonValue", () => {
    const shared = { a: 1 };
    const cycle: Record<string, unknown> = {};
    cycle["a"] = cycle;
    cycle["b"] = cycle;

    it.each([
        [{ a: [1, null, "x", true] }, true],
        [[shared, shared], true],
        [Object.freeze(Object.create(null) as object), true],
        [{ a: undefined }, false],
        [Number.NaN, false],
        [new Date(), false],
        [() => 1, false],
        [cycle, false],
    ])("checks %#", (value, expected) => {
        expect(isJsonValue(value)).toBe(expected);
    });
});

it("refuses an array with a hole or an extra property", () => {
    expect(isJsonValue(new Array(2))).toBe(false);
    expect(isJsonValue(Object.assign([1], { a: 1 }))).toBe(false);
    expect(isJsonValue(Object.assign(new Array(1), { a: 1 }))).toBe(false);
});

it("passes an object with a property that writing leaves out", () => {
    const hidden = Object.defineProperty({ b: 1 }, "a", { value: 1 });
    for (const value of [{ [Symbol("a")]: 1, b: 1 }, hidden]) {
        expect(isJsonValue(value)).toBe(true);
        expect(JSON.stringify(value)).toBe('{"b":1}');
    }
});

it("is false for a value that cannot be read", () => {
    const value = {
        get a(): never {
            throw new Error("unreadable");
        },
    };

    expect(isJsonValue(value)).toBe(false);
    expect(isJsonValue([value])).toBe(false);
});

it("passes a list of more than 500 objects, and 500 levels", () => {
    const list = Array.from({ length: 1000 }, (_, id) => ({ id }));
    expect(isJsonValue(list)).toBe(true);

    let value: unknown = 1;
    for (let level = 0; level < 500; level += 1) value = [value];
    expect(isJsonValue(value)).toBe(true);
    expect(isJsonValue([value])).toBe(false);
});

it("passes an empty array", () => {
    expect(isJsonValue([])).toBe(true);
});

it("refuses an array with a hole before its last item", () => {
    const list = [1, 2, 3];
    delete list[1];
    expect(isJsonValue(list)).toBe(false);
});

it("ends on a value whose parts are shared or hold each other many times", () => {
    let shared: unknown = { a: 1 };
    for (let level = 0; level < 100; level += 1) shared = [shared, shared];
    expect(isJsonValue(shared)).toBe(true);

    const cycle: Record<string, unknown> = {};
    cycle["a"] = { up: cycle, again: cycle };
    cycle["b"] = { up: cycle, again: cycle };
    expect(isJsonValue(cycle)).toBe(false);
}, 2000);
