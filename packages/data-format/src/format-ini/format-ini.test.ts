import { describe, expect, it } from "vitest";
import { parseIni } from "../parse-ini/parse-ini.js";
import { formatIni } from "./format-ini.js";

describe("formatIni", () => {
    it("writes what parseIni reads back", () => {
        const document = {
            values: {
                "//registry.npmjs.org/:_authToken": "${TOKEN}",
                list: ["a", "b"],
                empty: "",
            },
            sections: {
                'remote "origin"': {
                    spaces: " x ",
                    comment: "p #1",
                    hash: "#fff",
                    quoted: '"a" "b"',
                    single: "'",
                    path: "C:\\new",
                    equals: "a=b",
                    __proto__x: "1",
                },
                none: {},
            },
        };
        const text = formatIni(document);
        expect(parseIni(text)).toEqual(document);
        document.sections['remote "origin"'].quoted = "plain";
        expect(
            parseIni({ text: formatIni(document), inlineComments: true }),
        ).toEqual(document);
    });

    it("writes numbers, booleans and null", () => {
        expect(
            formatIni({ values: { a: 1, b: false, c: null, d: undefined } }),
        ).toBe("a=1\nb=false\nc=\n");
        expect(formatIni({ sections: { a: {} } })).toBe("[a]\n");
        expect(formatIni({})).toBe("");
    });

    it("leaves out what INI cannot hold", () => {
        expect(
            formatIni({
                values: {
                    "": 1,
                    "a=b": 1,
                    "[a]": 1,
                    ";a": 1,
                    " a": 1,
                    "a\nb": 1,
                    c: "1\nd=2",
                    ok: "1",
                },
                sections: { "a]\n[b": { x: 1 }, " c": { x: 1 } },
            }),
        ).toBe("ok=1\n");
    });
});
