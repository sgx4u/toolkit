import { describe, expect, it } from "vitest";
import { isLanguageTag } from "./is-language-tag.js";

describe("isLanguageTag", () => {
    it("accepts well-formed tags, registered or not", () => {
        expect(isLanguageTag("en")).toBe(true);
        expect(isLanguageTag("en-US")).toBe(true);
        expect(isLanguageTag("zh-Hans-CN")).toBe(true);
        expect(isLanguageTag("xx-YY")).toBe(true);
        expect(isLanguageTag("EN-us")).toBe(true);
        expect(isLanguageTag("und")).toBe(true);
    });

    it("rejects ill-formed tags and empty text", () => {
        expect(isLanguageTag("en_US")).toBe(false);
        expect(isLanguageTag("i-klingon")).toBe(false);
        expect(isLanguageTag("en-")).toBe(false);
        expect(isLanguageTag("")).toBe(false);
        expect(isLanguageTag("C")).toBe(false);
    });
});
