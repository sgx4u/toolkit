import { describe, expect, it } from "vitest";
import { toJsonValue } from "./to-json-value.js";

describe("toJsonValue", () => {
    it.each([
        [1n, "1"],
        [Number.NaN, "NaN"],
        [-Infinity, "-Infinity"],
        [undefined, null],
        [() => 1, null],
        [Symbol("id"), "Symbol(id)"],
        [/a+/g, "/a+/g"],
        [new Date(0), "1970-01-01T00:00:00.000Z"],
        [new Date(Number.NaN), null],
        [new URL("https://example.com/a"), "https://example.com/a"],
        [new Set([1, 2]), [1, 2]],
        [new Uint8Array([1, 2]), [1, 2]],
        [new BigInt64Array([5n]), ["5"]],
        [new Map([["a", 1]]), { a: 1 }],
        [new Map([[1, "a"]]), [[1, "a"]]],
        [{ a: undefined, b: () => 1, c: [undefined] }, { c: [null] }],
        [
            [new Number(1), new String("a")],
            [1, "a"],
        ],
    ])("copies %#", (value, expected) => {
        expect(toJsonValue({ value })).toEqual(expected);
    });

    it("keeps the fields of an error and its cause", () => {
        const cause = new Error("disk full");
        const error = Object.assign(new TypeError("save failed", { cause }), {
            code: "E_SAVE",
        });

        expect(toJsonValue({ value: error })).toMatchObject({
            name: "TypeError",
            message: "save failed",
            code: "E_SAVE",
            cause: { name: "Error", message: "disk full" },
        });
        expect(
            toJsonValue({ value: new AggregateError([cause], "all") }),
        ).toMatchObject({ errors: [{ message: "disk full" }] });
    });

    it("marks cycles but copies a shared object each time", () => {
        const shared = { a: 1 };
        const value: Record<string, unknown> = { x: shared, y: shared };
        value["self"] = [value];

        expect(toJsonValue({ value })).toEqual({
            x: { a: 1 },
            y: { a: 1 },
            self: ["[Circular]"],
        });
    });

    it("marks what it cannot read", () => {
        const value = {
            get broken(): never {
                throw new Error("no");
            },
            json: {
                toJSON() {
                    throw new Error("no");
                },
            },
        };
        const { proxy, revoke } = Proxy.revocable({}, {});
        revoke();

        expect(toJsonValue({ value })).toEqual({
            broken: "[Unreadable]",
            json: "[Unreadable]",
        });
        expect(toJsonValue({ value: [proxy] })).toEqual(["[Unreadable]"]);
    });

    it("stops at the limits", () => {
        const value = { a: { b: { c: 1 } }, d: 2 };

        expect(toJsonValue({ value, maximumDepth: 1 })).toEqual({
            a: "[Too deep]",
            d: 2,
        });
        expect(toJsonValue({ value, maximumItems: 1 })).toEqual({
            a: { "[Truncated]": "[Truncated]" },
            "[Truncated]": "[Truncated]",
        });
        expect(
            toJsonValue({ value: new Map([["a", 1]]), maximumItems: 0 }),
        ).toEqual({ "[Truncated]": "[Truncated]" });
        expect(
            toJsonValue({
                value,
                maximumDepth: Number.NaN,
                maximumItems: Number.NaN,
            }),
        ).toEqual(value);
        for (const maximumItems of [0, -1, Number.NEGATIVE_INFINITY]) {
            expect(toJsonValue({ value: [1, 2], maximumItems })).toEqual([
                "[Truncated]",
            ]);
        }
    });

    it("finishes a deep value and a value that shares itself often", () => {
        let deep: unknown = 1;
        let wide: unknown = 1;
        for (let level = 0; level < 100_000; level += 1) deep = [deep];
        for (let level = 0; level < 60; level += 1) wide = [wide, wide];
        const started = performance.now();

        expect(() =>
            JSON.stringify(toJsonValue({ value: deep })),
        ).not.toThrow();
        toJsonValue({ value: wide });
        expect(performance.now() - started).toBeLessThan(2000);
    });

    it("copies an ArrayBuffer as its bytes, within the limit", () => {
        const { buffer } = new Uint8Array([7, 8]);
        expect(toJsonValue({ value: { buffer } })).toEqual({ buffer: [7, 8] });
        expect(toJsonValue({ value: buffer, maximumItems: 1 })).toEqual([
            7,
            "[Truncated]",
        ]);
    });

    it("drops __proto__ keys", () => {
        const value = JSON.parse('{"__proto__": {"a": 1}}') as unknown;

        const copy = toJsonValue({ value });
        expect(Object.keys(copy as object)).toEqual([]);
        expect(Object.getPrototypeOf(copy)).toBe(Object.prototype);
    });
});

it("writes the entries of headers, a query and a form", () => {
    const form = new FormData();
    form.append("tag", "a");
    form.append("tag", "b");
    form.append("photo", new Blob(["x"]), "cat.png");
    expect(
        toJsonValue({
            value: {
                headers: new Headers({ Accept: "text/html" }),
                query: new URLSearchParams("q=1&q=2&__proto__=3"),
                form,
            },
        }),
    ).toEqual({
        headers: { accept: "text/html" },
        query: { q: ["1", "2"] },
        form: { tag: ["a", "b"], photo: "cat.png" },
    });
});

it("writes a fetch request and response without the body", () => {
    const request = new Request("https://example.com/a", {
        method: "POST",
        headers: { "X-Id": "7" },
        body: "x",
    });
    const response = new Response("x", {
        status: 404,
        headers: { "Content-Type": "text/html" },
    });

    expect(toJsonValue({ value: { request, response } })).toEqual({
        request: {
            method: "POST",
            url: "https://example.com/a",
            headers: {
                "content-type": "text/plain;charset=UTF-8",
                "x-id": "7",
            },
        },
        response: {
            url: "",
            status: 404,
            headers: { "content-type": "text/html" },
        },
    });
    expect(request.bodyUsed).toBe(false);
    expect(response.bodyUsed).toBe(false);
});

it("gives the defaults for limits that are not numbers in range", () => {
    const value = Array.from({ length: 10_001 }, () => 1);
    const copy = toJsonValue({ value, maximumItems: Number.NaN });
    expect(copy).toHaveLength(10_001);
    expect((copy as unknown[]).at(-1)).toBe("[Truncated]");
    expect(toJsonValue({ value: [[1]], maximumDepth: -1 })).toEqual([[1]]);
    expect(toJsonValue({ value: [[1]], maximumDepth: Number.NaN })).toEqual([
        [1],
    ]);
});

it("copies a boxed value as the value, and a DataView as an object", () => {
    expect(
        toJsonValue({
            value: [Object("a"), Object(1), Object(false)] as unknown[],
        }),
    ).toEqual(["a", 1, false]);
    expect(toJsonValue({ value: new DataView(new ArrayBuffer(2)) })).toEqual(
        {},
    );
});

it("leaves out an undefined property", () => {
    expect(toJsonValue({ value: { a: undefined, b: 1 } })).toStrictEqual({
        b: 1,
    });
});

it("keeps null", () => {
    expect(toJsonValue({ value: null })).toBeNull();
});
