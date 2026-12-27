import { describe, expect, it } from "vitest";
import { parseTypedJson } from "../parse-typed-json/parse-typed-json.js";
import { serializeTypedJson } from "./serialize-typed-json.js";

describe("serializeTypedJson", () => {
    /** Writes a value and reads it back. */
    function copy(value: unknown): unknown {
        return parseTypedJson(serializeTypedJson(value)!);
    }

    it.each([
        null,
        true,
        "text",
        "",
        0,
        -0,
        Number.NaN,
        Infinity,
        -Infinity,
        undefined,
        12345678901234567890n,
        -5n,
        new Date(1_700_000_000_000),
        new Date(Number.NaN),
        /a\/b+/giu,
        new URL("https://example.com/a?b=1"),
        [1, "1", [undefined, null]],
        { a: undefined, b: { c: 1 }, typedJson: [] },
        new Map<unknown, unknown>([
            [1, "a"],
            [{ k: 1 }, new Set([2n])],
        ]),
        new Set(["a", -0]),
        new Uint8Array([1, 255]),
        new Float64Array([1.5, Number.NaN, -0]),
        new Float32Array([Infinity]),
        new BigUint64Array([18446744073709551615n]),
    ])("keeps %#", (value) => {
        expect(copy(value)).toStrictEqual(value);
    });

    it("keeps an ArrayBuffer", () => {
        const buffer = copy(new Uint8Array([7, 8]).buffer) as ArrayBuffer;

        expect(Array.from(new Uint8Array(buffer))).toEqual([7, 8]);
    });

    it("keeps shared and circular references", () => {
        const shared = { n: 1 };
        const value: Record<string, unknown> = { a: shared, b: [shared] };
        value["self"] = value;
        value["map"] = new Map([[shared, value]]);
        const read = copy(value) as {
            a: object;
            b: object[];
            self: object;
            map: Map<object, object>;
        };

        expect(read.self).toBe(read);
        expect(read.b[0]).toBe(read.a);
        expect(read.map.get(read.a)).toBe(read);
    });

    it("keeps nesting deeper than the call stack", () => {
        let value: unknown = 1;
        for (let level = 0; level < 100_000; level += 1) value = [value];
        let read = copy(value);
        let depth = 0;
        for (; Array.isArray(read); read = read[0]) depth += 1;

        expect(depth).toBe(100_000);
    });

    it("drops __proto__, symbol keys and prototypes of null", () => {
        const value = Object.assign(Object.create(null) as object, {
            [Symbol("s")]: 1,
            a: 1,
        });
        Object.defineProperty(value, "__proto__", {
            value: 1,
            enumerable: true,
        });

        expect(copy(value)).toStrictEqual({ a: 1 });
        expect(serializeTypedJson(value)).toBe('{"typedJson":[{"a":1},1]}');
    });

    class User {
        name = "Ada";
    }

    it.each([
        () => 1,
        Symbol("a"),
        new User(),
        new Error("no"),
        new WeakMap(),
        new DataView(new ArrayBuffer(1)),
        { deep: [() => 1] },
        10n ** 10_001n,
        new RegExp("a".repeat(10_001)),
        {
            get broken(): never {
                throw new Error("no");
            },
        },
    ])("returns undefined for %#", (value) => {
        expect(serializeTypedJson(value)).toBeUndefined();
    });
});

it("writes an invalid date, equal texts and each null as entries", () => {
    expect(serializeTypedJson([new Date(Number.NaN), "a", "a", null])).toBe(
        '{"typedJson":[["array",1,2,3,4],["date",null],"a","a",null]}',
    );
    expect(serializeTypedJson(new BigInt64Array([1n, -2n]))).toBe(
        '{"typedJson":[["typed","BigInt64Array",["1","-2"]]]}',
    );
});
