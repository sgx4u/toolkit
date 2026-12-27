import { describe, expect, it } from "vitest";
import { createJsonScan, finishScan, scanJson } from "./json-scan.util.js";

describe("json scan", () => {
    const texts = [
        "0",
        "-0",
        "-12.5e+3",
        "1E2",
        "01",
        "1.",
        ".5",
        "+1",
        "-",
        "1e",
        "2e-",
        "true",
        "tru",
        "nullx",
        "false ",
        '""',
        '"a\\nb\\u00e9\\/"',
        '"\\x"',
        '"\\u12g4"',
        '"a\tb"',
        '"open',
        "[]",
        "{}",
        "[1,]",
        "[,1]",
        "[1 2]",
        '{"a":1,}',
        '{"a" 1}',
        "{a:1}",
        '{"a":}',
        '{"a":[1,{"b":null}]}',
        "[}",
        "{]",
        "[1]]",
        "",
        "  ",
        " [ 1 ,\r\n 2 ] \t",
        "\u00a0[]",
        "1 2",
    ];

    /** Returns the error of `text`, read in chunks of `size` characters. */
    function check(text: string, size: number) {
        const scan = createJsonScan();
        for (let index = 0; index < text.length; index += size) {
            const chunk = text.slice(index, index + size);
            scanJson(scan, chunk);
            if (scan.error) break;

            scan.offset += chunk.length;
        }

        finishScan(scan);
        return scan.error;
    }

    /** Reports whether the engine reads `text`. */
    function isParsed(text: string): boolean {
        try {
            JSON.parse(text);
            return true;
        } catch {
            return false;
        }
    }

    it.each(texts)("agrees with JSON.parse on %j", (text) => {
        expect(check(text, 1000) === undefined).toBe(isParsed(text));
    });

    it.each(texts)("finds the same error in small chunks of %j", (text) => {
        expect(check(text, 1)).toEqual(check(text, 1000));
        expect(check(text, 3)).toEqual(check(text, 1000));
    });

    it("agrees with JSON.parse on every one-character edit", () => {
        const text = '{"a":[1,-2.5e1,true,null,"x\\n"],"b":{}}';
        const characters = [...'{}[]",:.-+e0 1\\tnx', ""];
        for (let index = 0; index < text.length; index += 1) {
            for (const character of characters) {
                const edited =
                    text.slice(0, index) + character + text.slice(index + 1);
                expect([edited, check(edited, 4) === undefined]).toEqual([
                    edited,
                    isParsed(edited),
                ]);
            }
        }
    });
});
