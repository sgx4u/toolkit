import { describe, expect, it } from "vitest";
import { parseLogfmt } from "../parse-logfmt/parse-logfmt.js";
import { formatLogfmt } from "./format-logfmt.js";

describe("formatLogfmt", () => {
    it("writes values and leaves undefined out", () => {
        expect(formatLogfmt({ foo: "bar", a: 14 })).toBe("foo=bar a=14");
        expect(formatLogfmt({ foo: true, bar: false })).toBe("foo bar=false");
        expect(formatLogfmt({ foo: null })).toBe("foo=");
        expect(formatLogfmt({ foo: undefined, bar: "x" })).toBe("bar=x");
        expect(formatLogfmt({ foo: "" })).toBe('foo=""');
        expect(formatLogfmt({})).toBe("");
    });

    it("quotes a value that needs it", () => {
        expect(formatLogfmt({ foo: "hello kitty" })).toBe('foo="hello kitty"');
        expect(formatLogfmt({ foo: "hello=kitty" })).toBe('foo="hello=kitty"');
        expect(formatLogfmt({ foo: 'say "hi"' })).toBe('foo="say \\"hi\\""');
        expect(formatLogfmt({ foo: "a\\b" })).toBe('foo="a\\\\b"');
        expect(formatLogfmt({ foo: "a\nb" })).toBe('foo="a\\nb"');
    });

    it("leaves out a key that cannot be written", () => {
        expect(formatLogfmt({ "bad key": "x", ok: "y" })).toBe("ok=y");
        expect(formatLogfmt({ "": "x" })).toBe("");
        expect(formatLogfmt({ "a=b": "x" })).toBe("");
    });

    it("round-trips through parseLogfmt", () => {
        const record = { user: "Ada Lovelace", admin: "yes" };
        expect(parseLogfmt(formatLogfmt(record))).toEqual(record);
    });
});
