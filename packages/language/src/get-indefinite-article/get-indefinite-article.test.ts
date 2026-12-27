import { describe, expect, it } from "vitest";
import { getIndefiniteArticle } from "./get-indefinite-article.js";

describe("getIndefiniteArticle", () => {
    it("chooses a or an from pronunciation", () => {
        expect(getIndefiniteArticle("apple")).toBe("an");
        expect(getIndefiniteArticle("honour")).toBe("an");
        expect(getIndefiniteArticle("unicorn")).toBe("a");
        expect(getIndefiniteArticle("8")).toBe("an");
        expect(getIndefiniteArticle("FBI")).toBe("an");
        expect(getIndefiniteArticle("cat")).toBe("a");
    });

    it("handles empty text, emoji, combining marks and other scripts", () => {
        expect(getIndefiniteArticle("")).toBe("a");
        expect(getIndefiniteArticle("👨‍👩‍👧")).toBe("a");
        expect(getIndefiniteArticle("e\u0301")).toBe("an");
        expect(getIndefiniteArticle("مرحبا")).toBe("a");
        expect(getIndefiniteArticle("你好")).toBe("a");
        expect(getIndefiniteArticle("a\r\nb")).toBe("an");
        expect(getIndefiniteArticle("\uD800")).toBe("a");
    });

    it.each([
        { text: "5", expected: "a" },
        { text: "8000", expected: "an" },
        { text: "11", expected: "an" },
        { text: "11th", expected: "an" },
        { text: "18", expected: "an" },
        { text: "123", expected: "a" },
        { text: "CIA", expected: "a" },
        { text: "X-ray", expected: "an" },
        { text: "110", expected: "a" },
        { text: "180", expected: "a" },
        { text: "1100", expected: "an" },
        { text: "1,800", expected: "a" },
        { text: "11,000", expected: "an" },
        { text: "800", expected: "an" },
        { text: "U-turn", expected: "a" },
        { text: "x-axis", expected: "an" },
        { text: "EU", expected: "an" },
        { text: "MP3", expected: "an" },
        { text: "ONE", expected: "a" },
        { text: "universal truth", expected: "a" },
        { text: "unimportant", expected: "an" },
        { text: "usage", expected: "a" },
        { text: "usher", expected: "an" },
        { text: "one-off", expected: "a" },
        { text: "onerous", expected: "an" },
        { text: "honorable", expected: "an" },
        { text: "hone", expected: "a" },
        { text: "école", expected: "an" },
        { text: '"hour"', expected: "an" },
        { text: "ewe", expected: "a" },
        { text: "unanimous vote", expected: "a" },
        { text: "urinal", expected: "a" },
        { text: "Xbox", expected: "an" },
        { text: "xylophone", expected: "a" },
        { text: "Honolulu", expected: "a" },
        { text: "honorary degree", expected: "an" },
        { text: "Utah", expected: "a" },
        { text: "Ugandan", expected: "a" },
        { text: "unibrow", expected: "a" },
        { text: "unigram", expected: "a" },
        { text: "unidentified object", expected: "an" },
        { text: "oneness", expected: "a" },
    ])("returns $expected for $text", ({ text, expected }) => {
        expect(getIndefiniteArticle(text)).toBe(expected);
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = `"${"!".repeat(99_998)}a`;
        const started = Date.now();
        expect(getIndefiniteArticle(text)).toBe("an");
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each(["NASA", "NATO", "RAM", "SIM card", "LASER", "SIMs"])(
        "reads %s as a word",
        (text) => {
            expect(getIndefiniteArticle(text)).toBe("a");
        },
    );

    it.each(["SWAT", "HIPAA", "SARS", "HEPA", "SPAM"])(
        "says %s as a word",
        (word) => {
            expect(getIndefiniteArticle(word)).toBe("a");
        },
    );

    it("reads a word in capitals letter by letter", () => {
        expect(getIndefiniteArticle("SALE")).toBe("an");
        expect(getIndefiniteArticle("sale")).toBe("a");
    });

    it("gives both accent forms one article", () => {
        expect(getIndefiniteArticle("über".normalize("NFD"))).toBe("an");
    });
});

describe("getIndefiniteArticle with common words", () => {
    it.each(
        (
            "unary unipolar unimodal uniaxial uvula uni uniform unit url " +
            "usb uuid uint8 ufo ui using user usurp ukulele ouija onetime " +
            "EULA URL US hero"
        ).split(" "),
    )("takes a before %s", (word) => {
        expect(getIndefiniteArticle(word)).toBe("a");
    });

    it.each(
        (
            "unimportant unidentified uninformed unironed unitemized " +
            "unarmed ubuntu uncle utter urn hour html http Euler EU " +
            "MSc mRNA nth " +
            "HTML FBI"
        ).split(" "),
    )("takes an before %s", (word) => {
        expect(getIndefiniteArticle(word)).toBe("an");
    });
});
