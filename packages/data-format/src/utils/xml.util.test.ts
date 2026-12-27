import { describe, expect, it } from "vitest";
import {
    describeCodeUnit,
    isSpacePreserved,
    readXmlName,
    searchDisallowedXmlCharacter,
} from "./xml.util.js";

describe("readXmlName", () => {
    it("reads the name that starts at the index", () => {
        expect(readXmlName("<media:thumb-1.a x", 1)).toBe("media:thumb-1.a");
        expect(readXmlName("_é𐐷", 0)).toBe("_é𐐷");
    });

    it("finds no name where none starts", () => {
        for (const text of ["1a", "-a", ".a", " a", "", "×"]) {
            expect(readXmlName(text, 0)).toBeUndefined();
        }
    });
});

describe("searchDisallowedXmlCharacter", () => {
    it("finds control characters and halves of a surrogate pair", () => {
        for (const character of ["\u0000", "\u000B", "\uD800", "\uFFFF"]) {
            expect(searchDisallowedXmlCharacter(`a${character}b`)).toBe(1);
        }
        expect(searchDisallowedXmlCharacter("a\t\r\n\u{1F600}b")).toBe(-1);
    });
});

describe("describeCodeUnit", () => {
    it("names a character by at least four digits", () => {
        expect(describeCodeUnit("a\u000B", 1)).toBe("U+000B");
        expect(describeCodeUnit("\uFFFE", 0)).toBe("U+FFFE");
    });
});

describe("isSpacePreserved", () => {
    it("follows xml:space, and the parent without it", () => {
        expect(isSpacePreserved({ "xml:space": "preserve" }, false)).toBe(true);
        expect(isSpacePreserved({ "xml:space": "default" }, true)).toBe(false);
        expect(isSpacePreserved({}, true)).toBe(true);
        expect(isSpacePreserved({ "xml:space": "other" }, false)).toBe(false);
    });
});
