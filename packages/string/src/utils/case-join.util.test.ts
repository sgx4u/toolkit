import { describe, expect, it } from "vitest";
import {
    joinCaseWords,
    joinSentenceCase,
    writeTitleWords,
} from "./case-join.util.js";

describe("joinCaseWords", () => {
    it("joins camel, snake and constant case", () => {
        expect(
            joinCaseWords({
                words: ["foo", "Bar"],
                caseName: "camel",
                locale: undefined,
                keepConsecutiveUppercase: false,
            }),
        ).toBe("fooBar");
        expect(
            joinCaseWords({
                words: ["foo", "bar"],
                caseName: "snake",
                locale: undefined,
                keepConsecutiveUppercase: false,
            }),
        ).toBe("foo_bar");
        expect(
            joinCaseWords({
                words: ["foo", "bar"],
                caseName: "constant",
                locale: undefined,
                keepConsecutiveUppercase: false,
            }),
        ).toBe("FOO_BAR");
        expect(
            joinCaseWords({
                words: [],
                caseName: "camel",
                locale: undefined,
                keepConsecutiveUppercase: false,
            }),
        ).toBe("");
        expect(
            joinCaseWords({
                words: [""],
                caseName: "pascal",
                locale: undefined,
                keepConsecutiveUppercase: false,
            }),
        ).toBe("");
    });

    it("keeps an acronym when asked", () => {
        expect(
            joinCaseWords({
                words: ["user", "ID"],
                caseName: "camel",
                locale: undefined,
                keepConsecutiveUppercase: true,
            }),
        ).toBe("userID");
        expect(
            joinCaseWords({
                words: ["XML", "Http", "Request"],
                caseName: "pascal",
                locale: undefined,
                keepConsecutiveUppercase: true,
            }),
        ).toBe("XMLHttpRequest");
        expect(
            joinCaseWords({
                words: ["Http"],
                caseName: "pascal",
                locale: undefined,
                keepConsecutiveUppercase: true,
            }),
        ).toBe("Http");
    });
});

describe("joinSentenceCase", () => {
    it("uppercases the first grapheme of the joined phrase", () => {
        expect(
            joinSentenceCase({ words: ["foo", "Bar"], locale: undefined }),
        ).toBe("Foo bar");
        expect(joinSentenceCase({ words: [], locale: undefined })).toBe("");
        expect(
            joinSentenceCase({ words: ["e\u0301clair"], locale: undefined }),
        ).toBe("E\u0301clair");
    });
});

describe("writeTitleWords", () => {
    it("capitalizes every word by default and keeps APA small words down", () => {
        expect(
            writeTitleWords({
                words: ["the", "lord", "of", "the", "rings"],
                locale: undefined,
                style: "capitalize-every-word",
                smallWords: undefined,
            }),
        ).toEqual(["The", "Lord", "Of", "The", "Rings"]);
        expect(
            writeTitleWords({
                words: ["the", "lord", "of", "the", "rings"],
                locale: undefined,
                style: "apa",
                smallWords: undefined,
            }),
        ).toEqual(["The", "Lord", "of", "the", "Rings"]);
        expect(
            writeTitleWords({
                words: ["war", "of", "peace"],
                locale: undefined,
                style: "apa",
                smallWords: ["of"],
            }),
        ).toEqual(["War", "of", "Peace"]);
        expect(
            writeTitleWords({
                words: ["war", "and", "peace"],
                locale: undefined,
                style: "chicago",
                smallWords: undefined,
            }),
        ).toEqual(["War", "and", "Peace"]);
    });
});
