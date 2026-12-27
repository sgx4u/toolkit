// eslint-disable-next-line no-restricted-imports -- objects of another realm, as a test runner makes them
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { encodeDynamoDbItem } from "./encode-dynamo-db-item.js";

const error = (rest: string): RangeError =>
    new RangeError(`encodeDynamoDbItem: ${rest}`);

/** Nests a value in `levels` lists. */
function nest(levels: number): unknown {
    let value: unknown = 1;
    for (let level = 0; level < levels; level += 1) value = [value];

    return value;
}

describe("encodeDynamoDbItem", () => {
    it("writes objects and bytes of another realm", () => {
        const item = runInNewContext(
            "({ b: new Uint8Array([1]), m: { a: 'b' } })",
        ) as object;

        expect(encodeDynamoDbItem(item)).toEqual({
            b: { B: "AQ==" },
            m: { M: { a: { S: "b" } } },
        });
    });

    it("writes every type", () => {
        expect(
            encodeDynamoDbItem({
                s: "Hello",
                empty: "",
                n: 123.45,
                big: 12345678901234567890n,
                yes: true,
                no: false,
                none: null,
                b: new TextEncoder().encode("this text is base64-encoded"),
                l: ["Cookies", 3.14159, []],
                m: { Name: "Joe", Age: 35 },
                ss: new Set(["Giraffe", "Hippo"]),
                ns: new Set<number | bigint>([42.2, -19, 7n]),
                bs: new Set([new TextEncoder().encode("Sunny")]),
            }),
        ).toEqual({
            s: { S: "Hello" },
            empty: { S: "" },
            n: { N: "123.45" },
            big: { N: "12345678901234567890" },
            yes: { BOOL: true },
            no: { BOOL: false },
            none: { NULL: true },
            b: { B: "dGhpcyB0ZXh0IGlzIGJhc2U2NC1lbmNvZGVk" },
            l: {
                L: [{ S: "Cookies" }, { N: "3.14159" }, { L: [] }],
            },
            m: { M: { Name: { S: "Joe" }, Age: { N: "35" } } },
            ss: { SS: ["Giraffe", "Hippo"] },
            ns: { NS: ["42.2", "-19", "7"] },
            bs: { BS: ["U3Vubnk="] },
        });
    });

    it.each([
        [2 ** 53, "9007199254740992"],
        [2 ** 60, "1152921504606846976"],
        [-(2 ** 60), "-1152921504606846976"],
        [2 ** 126, "85070591730234615865843651857942052864"],
        [1e38, "1e+38"],
        [-1e40, "-1e+40"],
    ])("writes the whole number %s as %s", (value, text) => {
        expect(encodeDynamoDbItem({ a: value, b: new Set([value]) })).toEqual({
            a: { N: text },
            b: { NS: [text] },
        });
    });

    it("takes an item typed by an interface", () => {
        // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- only an interface lacks an index signature
        interface Product {
            id: string;
        }
        const product: Product = { id: "p1" };

        expect(encodeDynamoDbItem(product)).toEqual({ id: { S: "p1" } });
    });

    it("writes a view of a larger buffer as its own bytes", () => {
        const bytes = new Uint8Array([0, 137, 80, 0]).subarray(1, 3);

        expect(encodeDynamoDbItem({ b: bytes })).toEqual({ b: { B: "iVA=" } });
    });

    it("leaves out undefined entries of the item and of maps", () => {
        expect(
            encodeDynamoDbItem({ a: undefined, m: { b: undefined, c: 1 } }),
        ).toEqual({ m: { M: { c: { N: "1" } } } });
        expect(encodeDynamoDbItem({})).toEqual({});
    });

    it("keeps __proto__ a plain attribute", () => {
        const item = JSON.parse('{ "__proto__": { "a": 1 } }') as Record<
            string,
            unknown
        >;

        const encoded = encodeDynamoDbItem(item);

        expect(Object.keys(encoded)).toEqual(["__proto__"]);
        expect(Object.getPrototypeOf(encoded)).toBe(Object.prototype);
    });

    it("takes an object without a prototype", () => {
        const item = Object.assign(Object.create(null) as object, { a: "b" });

        expect(encodeDynamoDbItem(item)).toEqual({ a: { S: "b" } });
    });

    it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
        "refuses the number %s",
        (value) => {
            const expected = error(
                `item.a must be a finite number, received ${value}`,
            );

            expect(() => encodeDynamoDbItem({ a: value })).toThrow(expected);
            expect(() => encodeDynamoDbItem({ a: new Set([value]) })).toThrow(
                expected,
            );
        },
    );

    it.each([
        ["a list with undefined", [undefined], "undefined"],
        ["a sparse list", new Array(1), "undefined"],
        ["a date", new Date(0), "an object that is not plain"],
        ["a map object", new Map(), "an object that is not plain"],
        ["a class instance", new (class A {})(), "an object that is not plain"],
        [
            "a typed array of numbers",
            new Int8Array(1),
            "an object that is not plain",
        ],
        ["a function", () => 1, "function"],
        ["a symbol", Symbol("a"), "symbol"],
    ])("refuses %s", (_name, value, received) => {
        expect(() => encodeDynamoDbItem({ a: { b: value } })).toThrow(
            error(
                `item.a must be a value DynamoDB can hold, received ${received}`,
            ),
        );
    });

    it.each([
        [new Set(), "an empty set"],
        [new Set(["a", 1]), "other values"],
        [new Set([true]), "other values"],
        [new Set([undefined]), "other values"],
    ])("refuses the set %o", (value, received) => {
        expect(() => encodeDynamoDbItem({ a: value })).toThrow(
            error(
                `item.a must be a set of only strings, only numbers or only bytes, and not empty, received ${received}`,
            ),
        );
    });

    it.each([null, [], "a", new Date(0)])("refuses the item %o", (item) => {
        expect(() => encodeDynamoDbItem(item as object)).toThrow(
            /^encodeDynamoDbItem: item must be a plain object/,
        );
    });

    it("holds 32 lists inside each other and no more", () => {
        const tooDeep = error(
            "item.a must be at most 32 lists and maps inside each other, received more",
        );
        const cycle: Record<string, unknown> = {};
        cycle.self = cycle;

        expect(() => encodeDynamoDbItem({ a: nest(32) })).not.toThrow();
        expect(() => encodeDynamoDbItem({ a: nest(33) })).toThrow(tooDeep);
        expect(() => encodeDynamoDbItem({ a: cycle })).toThrow(tooDeep);
    });
});
