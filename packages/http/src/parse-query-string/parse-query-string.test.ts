import { describe, expect, it } from "vitest";
import { formatQueryString } from "../format-query-string/format-query-string.js";
import { parseQueryString } from "./parse-query-string.js";

describe("parseQueryString", () => {
    it("reads pairs as the platform does", () => {
        expect(parseQueryString("?q=a+b%26&x=100%&f&=v&&e=")).toEqual({
            q: "a b&",
            x: "100%",
            f: "",
            "": "v",
            e: "",
        });
        expect(parseQueryString("")).toEqual({});
        expect(parseQueryString("a=1&a=2&a=3")).toEqual({ a: ["1", "2", "3"] });
    });

    it("keeps brackets and commas as text by default", () => {
        expect(parseQueryString("a[]=1&b=1,2&c[d]=1")).toEqual({
            "a[]": "1",
            b: "1,2",
            "c[d]": "1",
        });
    });

    it("reads the bracket and comma formats", () => {
        expect(
            parseQueryString({
                text: "a%5B%5D=1&b=2",
                arrayFormat: "bracket",
            }),
        ).toEqual({ a: ["1"], b: "2" });
        expect(
            parseQueryString({ text: "a=1,2%2C3&b=4", arrayFormat: "comma" }),
        ).toEqual({ a: ["1", "2,3"], b: "4" });
    });

    it("parses numbers and booleans only when nothing is lost", () => {
        expect(
            parseQueryString({
                text: "a=1&b=-2.5&c=007&d=1e400&e=12345678901234567890&f=true&g=&h=NaN&i=False",
                parseNumbers: true,
                parseBooleans: true,
            }),
        ).toEqual({
            a: 1,
            b: -2.5,
            c: "007",
            d: "1e400",
            e: "12345678901234567890",
            f: true,
            g: "",
            h: "NaN",
            i: "False",
        });
    });

    it("reads nested names", () => {
        const read = (text: string) =>
            parseQueryString({ text, nested: "bracket" });

        expect(read("f[s]=open&f[t][]=a&f[t][]=b")).toEqual({
            f: { s: "open", t: ["a", "b"] },
        });
        expect(read("i[1][p]=2&i[0][p]=1")).toEqual({
            i: [{ p: "1" }, { p: "2" }],
        });
        expect(read("y[2024]=a")).toEqual({ y: { 2024: "a" } });
        expect(read("0=a")).toEqual({ 0: "a" });
        expect(read("a=1&a[b]=2")).toEqual({ a: { b: "2" } });
        expect(read("a[b]=2&a=1")).toEqual({ a: "1" });
        expect(read("a[b=1&c[][d]=2&[e]=3&f[g]h]=4&i[[j]]=5")).toEqual({
            "a[b": "1",
            "c[][d]": "2",
            "[e]": "3",
            "f[g]h]": "4",
            "i[[j]]": "5",
        });
    });

    it("reads back what formatQueryString writes", () => {
        const query = {
            filter: { status: "open", tag: ["a", "b"] },
            items: [{ price: "1" }, { price: "2" }],
        };

        expect(
            parseQueryString({
                text: formatQueryString({ query, nested: "bracket" }),
                nested: "bracket",
            }),
        ).toEqual(query);
    });

    it.each([
        "__proto__=1",
        "__proto__[polluted]=1",
        "a[__proto__][polluted]=1",
        "constructor[prototype][polluted]=1",
        "a[constructor][prototype][polluted]=1",
        "%5F%5Fproto%5F%5F[polluted]=1",
    ])("cannot reach a prototype with %s", (text) => {
        const result = parseQueryString({ text, nested: "bracket" })!;

        expect(result).toEqual({});
        expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
        expect({}).not.toHaveProperty("polluted");
    });

    it("keeps flat names that only objects share", () => {
        expect(parseQueryString("constructor=x&toString=y")).toEqual({
            constructor: "x",
            toString: "y",
        });
        expect(
            parseQueryString({ text: "toString[a]=1", nested: "bracket" }),
        ).toEqual({ toString: { a: "1" } });
    });

    it("gives undefined over a limit", () => {
        expect(parseQueryString("a=1&".repeat(1001))).toBeUndefined();
        expect(
            parseQueryString({ text: "a=1&b=2", maximumKeys: 1 }),
        ).toBeUndefined();
        expect(
            parseQueryString({
                text: "a[b][c][d][e][f]=1",
                nested: "bracket",
            }),
        ).toBeDefined();
        expect(
            parseQueryString({
                text: "a[b][c][d][e][f][g]=1",
                nested: "bracket",
            }),
        ).toBeUndefined();
        expect(
            parseQueryString({
                text: `a${"[b]".repeat(100_000)}=1`,
                nested: "bracket",
            }),
        ).toBeUndefined();
    });

    it.each(["maximumDepth", "maximumKeys"] as const)(
        "refuses a bad %s",
        (name) => {
            for (const value of [0, -1, 1.5, Number.NaN]) {
                expect(() =>
                    parseQueryString({ text: "", [name]: value }),
                ).toThrow(`parseQueryString: ${name}`);
            }
        },
    );

    it("gives undefined for a name too deep for any limit", () => {
        const read = (depth: number) =>
            parseQueryString({
                text: `a${"[b]".repeat(depth)}=1`,
                nested: "bracket",
                maximumDepth: Infinity,
            });

        expect(read(1000)).toBeDefined();
        expect(read(1001)).toBeUndefined();
        expect(read(100_000)).toBeUndefined();
    });

    it("reads false as a boolean, and only when asked", () => {
        const text = "a=false&b=true";

        expect(parseQueryString({ text, parseBooleans: true })).toEqual({
            a: false,
            b: true,
        });
        expect(parseQueryString(text)).toEqual({ a: "false", b: "true" });
    });
});
