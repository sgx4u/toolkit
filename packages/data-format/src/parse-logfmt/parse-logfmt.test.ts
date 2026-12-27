import { describe, expect, it } from "vitest";
import { formatLogfmt } from "../format-logfmt/format-logfmt.js";
import { parseLogfmt } from "./parse-logfmt.js";

describe("parseLogfmt", () => {
    it("reads keys, quoted values, empty values and bare keys", () => {
        expect(parseLogfmt("hello")).toEqual({ hello: true });
        expect(parseLogfmt("hello=kitty")).toEqual({ hello: "kitty" });
        expect(parseLogfmt('baz="hello kitty"')).toEqual({
            baz: "hello kitty",
        });
        expect(parseLogfmt("key=")).toEqual({ key: "" });
        expect(parseLogfmt('key=""')).toEqual({ key: "" });
        expect(parseLogfmt("foo=true bar=false")).toEqual({
            foo: "true",
            bar: "false",
        });
        expect(parseLogfmt("a=1 a=2")).toEqual({ a: "2" });
        expect(parseLogfmt("")).toEqual({});
        expect(parseLogfmt("level=info msg=ok\n")).toEqual({
            level: "info",
            msg: "ok",
        });
        expect(parseLogfmt("level=info msg=ok\r\n")).toEqual({
            level: "info",
            msg: "ok",
        });
        expect(parseLogfmt("level=info msg=ok\r")).toEqual({
            level: "info",
            msg: "ok",
        });
        expect(parseLogfmt("msg=hello\nworld")).toEqual({
            msg: "hello\nworld",
        });
        expect(parseLogfmt("=nokey ok=1")).toEqual({ nokey: true, ok: "1" });
        expect(parseLogfmt('msg="unterminated')).toEqual({
            msg: "unterminated",
        });
    });

    it("decodes quoted escapes", () => {
        expect(parseLogfmt('msg="quoted \\" value"')).toEqual({
            msg: 'quoted " value',
        });
        expect(parseLogfmt('msg="a\\\\b"')).toEqual({ msg: "a\\b" });
        expect(parseLogfmt('msg="a\\nb"')).toEqual({ msg: "a\nb" });
        expect(parseLogfmt('msg="a\\tb"')).toEqual({ msg: "a\tb" });
        expect(parseLogfmt('msg="a\\rb"')).toEqual({ msg: "a\rb" });
    });

    it("keeps a __proto__ key", () => {
        expect(parseLogfmt("__proto__=safe")["__proto__"]).toBe("safe");
        expect(Object.getPrototypeOf(parseLogfmt("A=1"))).toBe(null);
    });

    it("round-trips string values written by formatLogfmt", () => {
        const record = {
            PLAIN: "ok",
            SPACE: "a b",
            EMPTY: "",
            QUOTE: 'say "hi"',
            SLASH: "a\\b",
            LINE: "a\nb",
        };
        expect(parseLogfmt(formatLogfmt(record))).toEqual(record);
    });
});
