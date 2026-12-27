import { describe, expect, it } from "vitest";
import { parseDataUrl } from "./parse-data-url.js";

describe("parseDataUrl", () => {
    it("reads percent-encoded text", () => {
        expect(
            parseDataUrl(" DATA:Text/HTML;Charset=UTF-8,%C3%A9é%zz%4#x"),
        ).toEqual({
            mediaType: "text/html",
            parameters: { charset: "UTF-8" },
            bytes: new TextEncoder().encode("éé%zz%4"),
            isBase64: false,
        });
    });

    it("reads Base64", () => {
        const result = parseDataUrl("data:image/png; BASE64,i V\nA%3D");

        expect(result?.isBase64).toBe(true);
        expect([...result!.bytes]).toEqual([137, 80]);
    });

    it.each([
        ["data:,a", "text/plain", { charset: "US-ASCII" }],
        ["data:;base64,", "text/plain", { charset: "US-ASCII" }],
        ["data:;charset=utf-8,a", "text/plain", { charset: "utf-8" }],
        ["data:nonsense,a", "text/plain", { charset: "US-ASCII" }],
        [
            'data:a/b;x="1";x=2;y;__proto__=3,a',
            "a/b",
            { x: "1", ["__proto__"]: "3" },
        ],
        ['data:a/b;name="a;b";x=1,a', "a/b", { name: "a;b", x: "1" }],
        ['data:a/b;name="a;b,a', "a/b", { name: '"a;b' }],
        ['data:a/b;name="a\\"b;\\\\";x=1,a', "a/b", { name: 'a"b;\\', x: "1" }],
        ["data:a/b;c d=1;x=1,a", "a/b", { x: "1" }],
    ])("reads the type of %j", (url, mediaType, parameters) => {
        const result = parseDataUrl(url);

        expect(result?.mediaType).toBe(mediaType);
        expect(result?.parameters).toEqual(parameters);
        expect(Object.getPrototypeOf(result!.parameters)).toBe(
            Object.prototype,
        );
    });

    it.each(["", "data:", "data:text/plain", "http://a,b", "data:;base64,@@"])(
        "gives undefined for %j",
        (url) => {
            expect(parseDataUrl(url)).toBeUndefined();
        },
    );
});
