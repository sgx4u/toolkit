import { describe, expect, it } from "vitest";
import * as xmlPackage from "./topics/xml.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters.
 */
const timeLimitMs = 2000;
const length = 100_000;

const hostileTexts = [
    "a".repeat(length),
    "<".repeat(length),
    "<a>".repeat(length / 3),
    `<a>${"<!--".repeat(length / 4)}`,
    `<a>${"<?a ".repeat(length / 4)}`,
    `<a>${"<![CDATA[".repeat(length / 9)}`,
    `<a>${"x<!---->y<?p?>".repeat(length / 14)}</a>`,
    `<a>${"x<?p?>".repeat(length / 6)}</a>`,
    `<a>${"<b/>\n".repeat(length / 5)}</a>`,
    `<a>${"&".repeat(length)}</a>`,
    `<a>&#${"1".repeat(length)}</a>`,
    `<a>${"&amp;".repeat(length / 5)}</a>`,
    `<a ${Array.from({ length: length / 10 }, (_, index) => `a${String(index)}="1"`).join(" ")}/>`,
    `<a x="${"<".repeat(length)}`,
    `<a${" ".repeat(length)}`,
    `<${"a".repeat(length)}`,
    `<?xml version="1.0"${" ".repeat(length)}`,
    `<!DOCTYPE a [${"<!--".repeat(length / 4)}`,
    `<!DOCTYPE a ${'"'.repeat(length + 1)}`,
    " <!---->".repeat(length / 8),
    `<a>${"\r\n".repeat(length / 2)}&nbsp;</a>`,
    `<!DOCTYPE a [${"<!ENTITY x 'y'>".repeat(length / 15)}]><a>&y;</a>`,
    // Read up to `&y;`, so the search for its declaration passes over them all.
    `<!DOCTYPE a><a><!-- ${"<!ENTITY ".repeat(length / 9)}-->&y;</a>`,
    `<!DOCTYPE a><a>${"<?p <!ENTITY ?>".repeat(length / 15)}&y;</a>`,
];

describe("hostile input", () => {
    it("parses every text in time", () => {
        for (const source of hostileTexts) {
            const start = performance.now();
            const tree = xmlPackage.parseXml(source);
            if (tree !== undefined) xmlPackage.formatXml({ element: tree });
            expect(performance.now() - start, source.slice(0, 40)).toBeLessThan(
                timeLimitMs,
            );
        }
    });

    it("finds the error of every text in time", () => {
        for (const source of hostileTexts) {
            const start = performance.now();
            xmlPackage.findXmlError(source);
            expect(performance.now() - start, source.slice(0, 40)).toBeLessThan(
                timeLimitMs,
            );
        }
    });

    it("builds a long list in time", () => {
        const item = Array.from({ length }, (_, index) => index);
        const start = performance.now();
        xmlPackage.createXmlElement({ name: "a", content: { item } });
        expect(performance.now() - start).toBeLessThan(timeLimitMs);
    });

    it("follows a long path in time", () => {
        const element = xmlPackage.parseXml("<a><a/></a>")!;
        const start = performance.now();
        xmlPackage.findXmlElements({ element, path: "a/".repeat(length) });
        expect(performance.now() - start).toBeLessThan(timeLimitMs);
    });
});
