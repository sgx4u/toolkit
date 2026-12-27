import { describe, expect, it } from "vitest";
import { parseXml } from "../parse-xml/parse-xml.js";
import { findXmlError } from "./find-xml-error.js";

const unknown = (name: string): string =>
    `Unknown entity &${name};; XML has only &lt; &gt; &amp; &apos; and &quot;`;
const nameless = "Expected a name after '<'; write '<' in text as &lt;";
const bare = "'&' starts no reference; write it as &amp;";

describe("findXmlError", () => {
    it.each([
        ["", "The text has no root element", 0],
        [" <!--a--> ", "The text has no root element", 10],
        ["text", "Expected '<' to start the root element", 0],
        ["<a>Tom & Jerry</a>", bare, 7],
        ['<a x="a&b"/>', bare, 7],
        ["<a>&nbsp;</a>", unknown("nbsp"), 3],
        ["<a>&#0;</a>", "&#0; is not a character XML can hold", 3],
        ["<a>&#x110000;</a>", "&#x110000; is not a character XML can hold", 3],
        ["<a>&#x;</a>", "Bad character reference", 3],
        ["<a>& ]]></a>", bare, 3],
        ["<a>]]>&</a>", "']]>' is not allowed in text", 3],
        ["<a>\u0000</a>", "The character U+0000 is not allowed in XML", 3],
        [
            "<a><!--\u000B--></a>",
            "The character U+000B is not allowed in XML",
            7,
        ],
        ["<a x=\u0000/>", "The character U+0000 is not allowed in XML", 5],
        [
            "<a></b>\u0000",
            "Expected </a> to close the <a> on line 1, found </b>",
            3,
        ],
        [
            "<a>\u{1F600}\uD83D</a>",
            "The character U+D83D is not allowed in XML",
            5,
        ],
        [
            "<a>\u{1F600}\uDE00</a>",
            "The character U+DE00 is not allowed in XML",
            5,
        ],
        [
            "<a>\u{1F600}</b>\uD83D",
            "Expected </a> to close the <a> on line 1, found </b>",
            5,
        ],
        ["<a>", "The element <a> is never closed", 0],
        ["<a><b>x & y", "The element <b> is never closed", 3],
        [
            "<a><b></a></b>",
            "Expected </b> to close the <b> on line 1, found </a>",
            6,
        ],
        ["<a></a x>", "Expected '>' to end </a", 7],
        ["<a></ a>", "Expected a name after '</'", 5],
        ["<a/><b/>", "Only one root element is allowed", 4],
        ["<a/>x", "Unexpected text after the root element", 4],
        ["<a/></a>", "Unexpected end tag </a>", 4],
        ["</a>", "Expected the root element, found an end tag", 0],
        ['<a x="1" x="2"/>', "The attribute x is repeated", 9],
        ['<a x="1"y="2"/>', "Expected a space, '>' or '/>'", 8],
        ["<a x/>", "Expected '=' after the attribute x", 4],
        ["<a x=1/>", "The value of the attribute x must be in quotes", 5],
        ['<a x="1/>', "The value of the attribute x is not closed", 5],
        ['<a x="<"/>', "'<' is not allowed in an attribute value", 6],
        ['<a "1"/>', "Expected an attribute name", 3],
        ["<a ", "The start tag <a> is not closed", 0],
        ["<a>1 < 2</a>", nameless, 5],
        ["<a><!--</a>", "The comment is not closed", 3],
        ["<a><!-- -- --></a>", "'--' is not allowed in a comment", 8],
        ["<a><![CDATA[x</a>", "The CDATA section is not closed", 3],
        [
            "<![CDATA[x]]><a/>",
            "A CDATA section is allowed only inside the root element",
            0,
        ],
        ["<a><??></a>", "Expected a name after '<?'", 5],
        ["<a><?p!?></a>", "Expected a space or '?>' after <?p", 6],
        ["<a><?p</a>", "Expected a space or '?>' after <?p", 6],
        ["<a><?p x</a>", "The processing instruction is not closed", 3],
        [
            ' <?xml version="1.0"?><a/>',
            "An XML declaration is allowed only at the very start",
            1,
        ],
        ['<?xml encoding="UTF-8"?><a/>', "The XML declaration is not valid", 0],
        ["<!DOCTYPE><a/>", "Expected a space and a name after <!DOCTYPE", 9],
        ["<!DOCTYPE a [<a/>", "The DOCTYPE is not closed", 0],
        ['<!DOCTYPE a "><a/>', "The DOCTYPE is not closed", 0],
        ["<!DOCTYPE a [[]]><a/>", "Unexpected '[' in the DOCTYPE", 13],
        ["<!DOCTYPE a ]><a/>", "Unexpected ']' in the DOCTYPE", 12],
        ["<!DOCTYPE a <><a/>", "Unexpected '<' in the DOCTYPE", 12],
        [
            "<!DOCTYPE a><!DOCTYPE a><a/>",
            "A DOCTYPE is allowed only once, before the root element",
            12,
        ],
        [
            "<a/><!DOCTYPE a>",
            "A DOCTYPE is allowed only before the root element",
            4,
        ],
    ])("reports %j", (text, message, offset) => {
        expect(findXmlError(text)).toEqual({
            message,
            offset,
            line: 1,
            column: offset + 1,
        });
        expect(parseXml(text)).toBeUndefined();
    });

    it("says when a DOCTYPE declares the entity", () => {
        const text = '<!DOCTYPE a [<!ENTITY co "Acme">]><a>&co;</a>';
        expect(findXmlError(text)?.message).toBe(
            "The entity &co; is declared in the DOCTYPE, which is not read",
        );
        expect(findXmlError(text.replace("&co;", "&other;"))?.message).toBe(
            unknown("other"),
        );
    });

    it.each([
        '<!DOCTYPE a><a><!-- <!ENTITY co "x"> -->&co;</a>',
        '<!DOCTYPE a><a><![CDATA[<!ENTITY co "x">]]>&co;</a>',
        '<!DOCTYPE a><a><?p <!ENTITY co "x"> ?>&co;</a>',
        '<!DOCTYPE a [<!-- <!ENTITY co "x"> -->]><a>&co;</a>',
    ])("takes no declaration from %s", (text) => {
        expect(findXmlError(text)?.message).toContain("Unknown entity &co;");
    });

    it("finds a declaration after a value that starts a comment", () => {
        const text =
            '<!DOCTYPE a [<!ENTITY o "<!--"><!ENTITY co "x">]><a>&co;</a>';
        expect(findXmlError(text)?.message).toContain(
            "declared in the DOCTYPE",
        );
    });

    it("counts the place in the original text", () => {
        expect(findXmlError("\uFEFF<a>\r\n<b>\r😀 &x;</b>\r\n</a>")).toEqual({
            message: unknown("x"),
            offset: 13,
            line: 3,
            column: 4,
        });
        expect(findXmlError("\uFEFF&")).toMatchObject({
            offset: 1,
            line: 1,
            column: 1,
        });
        expect(findXmlError("<a>\r\n\u0000</a>")).toMatchObject({
            offset: 5,
            line: 2,
            column: 1,
        });
        expect(findXmlError("<a>\r\n")).toMatchObject({ offset: 0 });
        expect(findXmlError("\r\n")).toMatchObject({ offset: 2, line: 2 });
        expect(findXmlError("<a>\r\n <b>\r\n </c>\r\n</a>")?.message).toBe(
            "Expected </b> to close the <b> on line 2, found </c>",
        );
    });

    it("reports the 500 limit at the first element past it", () => {
        const text = "<a>".repeat(501) + "</a>".repeat(501);
        expect(findXmlError(text)).toMatchObject({
            message: "The element is more than 500 elements deep",
            offset: 1500,
        });
    });

    it("accepts exactly what parseXml reads", () => {
        const document =
            '<?xml version="1.0"?>\r\n<!DOCTYPE a [<!-- x --> <?p ?>]>\r\n<a x="1&amp;"><!--c--><![CDATA[<]]><?p q?>&#65;<b /></a >\n';
        expect(findXmlError(document)).toBeUndefined();
        expect(findXmlError(`\uFEFF${document}`)).toBeUndefined();
        const inserts = [
            "<",
            ">",
            "&",
            '"',
            "/",
            "]",
            "-",
            "?",
            "!",
            "\u0000",
            " ",
        ];
        for (let index = 0; index <= document.length; index += 1) {
            const variants = [
                document.slice(0, index),
                document.slice(0, index) + document.slice(index + 1),
                ...inserts.map(
                    (insert) =>
                        document.slice(0, index) +
                        insert +
                        document.slice(index),
                ),
            ];
            for (const text of variants) {
                const error = findXmlError(text);
                expect(error === undefined, text).toBe(
                    parseXml(text) !== undefined,
                );
                expect(error?.offset ?? 0).toBeLessThanOrEqual(text.length);
            }
        }
    });
});
