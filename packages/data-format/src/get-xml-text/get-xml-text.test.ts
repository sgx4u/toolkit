import { describe, expect, it } from "vitest";
import { findXmlElements } from "../find-xml-elements/find-xml-elements.js";
import { parseXml } from "../parse-xml/parse-xml.js";
import { getXmlText } from "./get-xml-text.js";

const feed = parseXml(
    "<rss><item><title>A <b>bold</b> one</title><empty/></item><item><title>B</title></item></rss>",
)!;

describe("getXmlText", () => {
    it("joins the text of the elements inside, in order", () => {
        expect(getXmlText(feed)).toBe("A bold oneB");
    });

    it("reads the first element at a path", () => {
        expect(getXmlText({ element: feed, path: "item/title" })).toBe(
            "A bold one",
        );
        expect(getXmlText({ element: feed, path: "item/empty" })).toBe("");
        expect(getXmlText({ element: feed, path: "item/link" })).toBe(
            undefined,
        );
    });

    it("opens CDATA, keeps spaces and leaves comments out", () => {
        const element = parseXml("<a> x<!-- no --><![CDATA[<y>]]>\n</a>")!;
        expect(getXmlText(element)).toBe(" x<y>\n");
    });

    it("joins fields with nothing between them", () => {
        expect(getXmlText(parseXml("<r>\n  <a>x</a>\n  <b>y</b>\n</r>")!)).toBe(
            "xy",
        );
    });

    it("maps a list of elements to a list of texts", () => {
        const titles: string[] = findXmlElements({
            element: feed,
            path: "item/title",
        }).map(getXmlText);
        expect(titles).toEqual(["A bold one", "B"]);
    });

    it("reads an element that carries a path property of its own", () => {
        const element = { ...parseXml("<a>x</a>")!, path: "r/a" };
        expect(getXmlText(element)).toBe("x");
    });
});
