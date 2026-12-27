import { describe, expect, it } from "vitest";
import {
    html5NamedCharacters,
    html5OptionalSemicolon,
} from "../data/html-named-characters.data.js";
import { unescapeHtmlEntityText } from "./html-entities.util.js";

describe("unescapeHtmlEntityText", () => {
    it("decodes at each level", () => {
        expect(unescapeHtmlEntityText({ text: "&amp;", level: "html5" })).toBe(
            "&",
        );
        expect(unescapeHtmlEntityText({ text: "&copy;", level: "html4" })).toBe(
            "\u00a9",
        );
        expect(unescapeHtmlEntityText({ text: "&#x80;", level: "xml" })).toBe(
            "€",
        );
    });

    it("decodes every name that may omit its semicolon", () => {
        for (const name of html5OptionalSemicolon) {
            expect(
                unescapeHtmlEntityText({ text: `&${name}`, level: "html5" }),
            ).toBe(html5NamedCharacters[name]);
        }
    });
});
