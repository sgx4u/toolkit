import { describe, expect, it } from "vitest";
import { extractJsonLd } from "./extract-json-ld.js";

function block(json: string, type = "application/ld+json"): string {
    return `<script type="${type}">${json}</script>`;
}

describe("extractJsonLd", () => {
    it("returns nothing without a block", () => {
        expect(extractJsonLd("")).toEqual([]);
        expect(extractJsonLd('<script>{"a":1}</script>')).toEqual([]);
        expect(extractJsonLd(block(""))).toEqual([]);
    });

    it("reads any case and parameters of the type", () => {
        expect(
            extractJsonLd(
                block('{"a":1}', "Application/LD+JSON") +
                    block('{"a":2}', " application/ld+json; charset=utf-8"),
            ),
        ).toEqual([{ a: 1 }, { a: 2 }]);
    });

    it("opens arrays and graphs and keeps the context", () => {
        expect(
            extractJsonLd(
                block(
                    '[{"@context":"c","@graph":[{"a":1,"n":{"b":2}},[{"@context":"d","a":2}],3,null]},{"a":3}]',
                ),
            ),
        ).toEqual([
            { "@context": "c", a: 1, n: { b: 2 } },
            { "@context": "d", a: 2 },
            { a: 3 },
        ]);
    });

    it("lists a graph holder that says more than its context", () => {
        expect(extractJsonLd(block('{"@id":"x","@graph":{"a":1}}'))).toEqual([
            { "@id": "x" },
            { a: 1 },
        ]);
    });

    it("skips invalid blocks and keeps the others", () => {
        expect(
            extractJsonLd(
                block("{oops}") +
                    block('<!-- {"a":1} -->') +
                    block('//<![CDATA[\n{"a":1}\n//]]>') +
                    block('{"a":"x\ny"}') +
                    block('{"a":"&amp;"}'),
            ),
        ).toEqual([{ a: "&amp;" }]);
    });

    it("drops a key that could change the prototype of a copy", () => {
        const [object] = extractJsonLd(
            block('{"@id":"x","__proto__":{"isAdmin":true}}'),
        );

        expect(Object.keys(object!)).toEqual(["@id"]);
        expect(Object.assign({}, object)).not.toHaveProperty("isAdmin");
    });

    it("reads nested elements but not templates and pictures", () => {
        expect(
            extractJsonLd(
                `<body><div>${block('{"a":1}')}</div><template>${block('{"a":2}')}</template><svg>${block('{"a":3}')}</svg>`,
            ),
        ).toEqual([{ a: 1 }]);
    });

    it("does not throw on very deep or very wide data", () => {
        const deep = `${"[".repeat(100_000)}${"]".repeat(100_000)}`;

        expect(extractJsonLd(block(deep))).toEqual([]);
        expect(
            extractJsonLd(block(`[${"{},".repeat(200_000)}{}]`)),
        ).toHaveLength(200_001);
    });

    it("gives the objects of a graph the same context object", () => {
        const [first, second] = extractJsonLd(
            '<script type="application/ld+json">{"@context":{"@vocab":"v"},"@graph":[{"a":1},{"a":2}]}</script>',
        );

        expect(first!["@context"]).toEqual({ "@vocab": "v" });
        expect(second!["@context"]).toBe(first!["@context"]);
    });
});
