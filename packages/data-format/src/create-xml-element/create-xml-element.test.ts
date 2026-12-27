import { describe, expect, it } from "vitest";
import { formatXml } from "../format-xml/format-xml.js";
import { parseXml } from "../parse-xml/parse-xml.js";
import { createXmlElement } from "./create-xml-element.js";
import type { CreateXmlElementRecordType } from "./create-xml-element.type.js";

function write(element: ReturnType<typeof createXmlElement>): string {
    return formatXml({ element, indent: 0, declaration: false });
}

describe("createXmlElement", () => {
    it("builds children from a record, repeating lists", () => {
        const element = createXmlElement({
            name: "url",
            content: {
                loc: "https://a.com/?b=1&c=2",
                priority: 0.8,
                tag: ["x", "y"],
                none: [],
                skipped: undefined,
                empty: "",
                flag: false,
            },
        });
        expect(write(element)).toBe(
            "<url><loc>https://a.com/?b=1&amp;c=2</loc><priority>0.8</priority><tag>x</tag><tag>y</tag><empty/><flag>false</flag></url>",
        );
        expect(parseXml(write(element))).toEqual(element);
    });

    it("nests records, also inside lists, and names with prefixes", () => {
        const element = createXmlElement({
            name: "soap:Envelope",
            attributes: {
                "xmlns:soap": "http://www.w3.org/2003/05/soap-envelope",
                id: 0,
                left: undefined,
            },
            content: {
                "soap:Body": {
                    Object: [{ Key: "a" }, { Key: "b" }],
                    children: { child: "c" },
                },
            },
        });
        expect(write(element)).toBe(
            '<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" id="0"><soap:Body><Object><Key>a</Key></Object><Object><Key>b</Key></Object><children><child>c</child></children></soap:Body></soap:Envelope>',
        );
    });

    it("takes a list of ready elements without changing it", () => {
        const parts = [
            createXmlElement({ name: "a", attributes: { x: true } }),
            createXmlElement({ name: "b", content: 1 }),
            createXmlElement({ name: "a" }),
        ];
        const element = createXmlElement({ name: "r", content: parts });
        expect(element.children).not.toBe(parts);
        expect(write(element)).toBe('<r><a x="true"/><b>1</b><a/></r>');
    });

    it("gives an empty element without content", () => {
        expect(createXmlElement({ name: "a" }).children).toEqual([]);
        for (const content of ["", {}, []]) {
            expect(createXmlElement({ name: "a", content }).children).toEqual(
                [],
            );
        }
    });

    it("keeps __proto__ as an ordinary name", () => {
        const element = createXmlElement({
            name: "a",
            attributes: JSON.parse('{"__proto__": "1"}') as Record<
                string,
                string
            >,
            content: JSON.parse(
                '{"__proto__": "2"}',
            ) as CreateXmlElementRecordType,
        });
        expect(write(element)).toBe(
            '<a __proto__="1"><__proto__>2</__proto__></a>',
        );
    });

    it.each([Number.NaN, Infinity, -Infinity])("refuses %d", (value) => {
        expect(() =>
            createXmlElement({ name: "a", content: { b: [value] } }),
        ).toThrow(
            new RangeError(
                `createXmlElement: content of <b> must be a finite number, received ${String(value)}`,
            ),
        );
        expect(() =>
            createXmlElement({ name: "a", attributes: { x: value } }),
        ).toThrow("attribute x of <a> must be a finite number");
    });

    it("leaves the depth of a record to formatXml", () => {
        const nest = (levels: number): CreateXmlElementRecordType =>
            levels === 1 ? { a: "" } : { a: nest(levels - 1) };
        const deepest = createXmlElement({ name: "a", content: nest(499) });
        expect(parseXml(write(deepest))).toEqual(deepest);
        const tooDeep = createXmlElement({ name: "a", content: nest(500) });
        expect(() => write(tooDeep)).toThrow("at most 500 elements deep");
    });

    it("leaves the depth of ready elements to formatXml", () => {
        let element = createXmlElement({ name: "a" });
        for (let level = 0; level < 500; level += 1) {
            element = createXmlElement({ name: "a", content: [element] });
        }
        expect(() => write(element)).toThrow("at most 500 elements deep");
    });

    it("has types that refuse ambiguous values", () => {
        const ready = createXmlElement({ name: "a" });
        const refused = (): unknown => [
            // @ts-expect-error A ready element is not a value of a record.
            createXmlElement({ name: "a", content: { b: ready } }),
            // @ts-expect-error A ready element is not an item of a list in a record.
            createXmlElement({ name: "a", content: { b: [ready] } }),
            // @ts-expect-error A single element goes in a list.
            createXmlElement({ name: "a", content: ready }),
            // @ts-expect-error null is not a value.
            createXmlElement({ name: "a", content: { b: null } }),
            // @ts-expect-error A Date has no one format.
            createXmlElement({ name: "a", content: { b: new Date() } }),
        ];
        expect(refused).toBeTypeOf("function");
    });
});
