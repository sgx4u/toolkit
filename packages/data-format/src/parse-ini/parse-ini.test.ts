import { describe, expect, it } from "vitest";
import { parseIni } from "./parse-ini.js";

describe("parseIni", () => {
    it("reads keys, sections, comments and blank lines", () => {
        const text =
            "\uFEFFroot = true\r\n\r\n; one\r# two\n[*.md]\nindent_size=2\n[ a ]\nx: 1\n[*.md]\nmax = 80\n";
        expect(parseIni(text)).toEqual({
            values: { root: "true" },
            sections: {
                "*.md": { indent_size: "2", max: "80" },
                a: { x: "1" },
            },
        });
    });

    it("reads a git config", () => {
        const text =
            '[remote "origin"]\n\turl = https://a.com/b.git\n\tfetch = +a:b\n\tfetch = +c:d\n\tfetch = e\n';
        expect(parseIni(text).sections).toEqual({
            'remote "origin"': {
                url: "https://a.com/b.git",
                fetch: ["+a:b", "+c:d", "e"],
            },
        });
    });

    it("reads an .npmrc, whose keys hold colons", () => {
        expect(
            parseIni("//registry.npmjs.org/:_authToken=${TOKEN}\nca[]=a=b")
                .values,
        ).toEqual({
            "//registry.npmjs.org/:_authToken": "${TOKEN}",
            "ca[]": "a=b",
        });
    });

    it("drops one pair of quotes and keeps backslashes", () => {
        expect(
            parseIni(
                `a = " x "\nb = 'y'\nc = "\nd = "it"s"\ne = C:\\new\nf = 'z"`,
            ).values,
        ).toEqual({
            a: " x ",
            b: "y",
            c: '"',
            d: 'it"s',
            e: "C:\\new",
            f: `'z"`,
        });
    });

    it("ends a value at a comment only when asked", () => {
        const text =
            '[s] ; note\na = p#1 #2\nb = "x ; y" # z\nskip ; off\nc =   # none';
        expect(parseIni({ text, inlineComments: true }).sections).toEqual({
            s: { a: "p#1", b: "x ; y", skip: "", c: "" },
        });
        expect(parseIni("a = p #1").values).toEqual({ a: "p #1" });
    });

    it("reads a key without a value and skips a value without a key", () => {
        expect(parseIni("skip-networking\na =\n= 1\n[open").values).toEqual({
            "skip-networking": "",
            a: "",
            "[open": "",
        });
    });

    it("keeps unusual keys safe", () => {
        const { values, sections } = parseIni(
            "__proto__ = 1\nconstructor = 2\n[__proto__]\npolluted = 1",
        );
        expect(Object.entries(values)).toEqual([
            ["__proto__", "1"],
            ["constructor", "2"],
        ]);
        expect(Object.keys(sections)).toEqual(["__proto__"]);
        expect(({} as Record<string, unknown>)["polluted"]).toBeUndefined();
    });
});
