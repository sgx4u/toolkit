import { describe, expect, it } from "vitest";
import { splitSentences } from "./split-sentences.js";

describe("splitSentences", () => {
    it("splits and trims sentences", () => {
        expect(splitSentences("Hello. World.")).toEqual(["Hello.", "World."]);
        expect(splitSentences("")).toEqual([]);
        expect(splitSentences("   ")).toEqual([]);
        expect(splitSentences({ text: "Hello. World.", locale: "en" })).toEqual(
            ["Hello.", "World."],
        );
        expect(
            splitSentences({ text: "Hello. World.", locale: "en_US" }),
        ).toEqual(["Hello.", "World."]);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: ["👨\u200d👩\u200d👧"] },
        { input: "e\u0301", expected: ["e\u0301"] },
        { input: "a\r\nb", expected: ["a", "b"] },
        { input: "\uD800", expected: ["\uD800"] },
        { input: "مرحبا", expected: ["مرحبا"] },
        { input: "你好", expected: ["你好"] },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(splitSentences(input)).toEqual(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "Hello.", locale: "en" });
        expect(splitSentences(input)).toEqual(["Hello."]);
        expect(input).toEqual({ text: "Hello.", locale: "en" });
    });

    it("finishes a long string quickly", () => {
        const start = performance.now();
        expect(splitSentences("a. ".repeat(40_000)).length).toBeGreaterThan(0);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});

describe("splitSentences abbreviations", () => {
    it.each([
        ["Dr. Smith went home.", ["Dr. Smith went home."]],
        ["Mr. He and Mrs. Ng met.", ["Mr. He and Mrs. Ng met."]],
        ["The U.S. Army left.", ["The U.S. Army left."]],
        ["I live in the U.S. He left.", ["I live in the U.S.", "He left."]],
        ["J. K. Rowling wrote it.", ["J. K. Rowling wrote it."]],
        ["It was I. You knew.", ["It was I.", "You knew."]],
        ["Room No. 5 is free.", ["Room No. 5 is free."]],
        ["I said no. We left.", ["I said no.", "We left."]],
        ["Meet at 5 p.m. Monday.", ["Meet at 5 p.m. Monday."]],
        ['(See e.g. "Dr. Ada".)', ['(See e.g. "Dr. Ada".)']],
        ["Ask Dr.\nSmith", ["Ask Dr.", "Smith"]],
        ["They sell cars etc. We buy.", ["They sell cars etc.", "We buy."]],
    ])("splits %j", (text, expected) => {
        expect(splitSentences(text)).toEqual(expected);
    });

    it.each([
        ["「好。」「行。」", ["「好。」", "「行。」"]],
        ["他说：“好。”“走吧。”", ["他说：“好。”", "“走吧。”"]],
        ["です。（注）あり。", ["です。", "（注）あり。"]],
        ["„Hallo.“„Ja.“", ["„Hallo.“", "„Ja.“"]],
        ["„Hallo.“ Dann.", ["„Hallo.“", "Dann."]],
    ])("gives an opening mark to its sentence in %j", (text, expected) => {
        expect(splitSentences(text)).toEqual(expected);
    });

    it("uses the list of the locale", () => {
        expect(
            splitSentences({ text: "M. Dupont est là.", locale: "fr-FR" }),
        ).toEqual(["M. Dupont est là."]);
        expect(
            splitSentences({ text: "Sra. Ruiz llegó.", locale: "es" }),
        ).toEqual(["Sra. Ruiz llegó."]);
    });
});

describe("splitSentences closing marks", () => {
    it.each([
        ["« Oui. » « Non. »", ["« Oui. »", "« Non. »"]],
        [
            "«\u00a0Oui.\u00a0» «\u202fNon\u202f?\u202f»",
            ["«\u00a0Oui.\u00a0»", "«\u202fNon\u202f?\u202f»"],
        ],
        [
            "Il dit : « Viens. » Puis il part.",
            ["Il dit : « Viens. »", "Puis il part."],
        ],
        ["( Oui. ) Non.", ["( Oui. )", "Non."]],
        ["„Ja.“ „Nein.“", ["„Ja.“", "„Nein.“"]],
        ["»Ja.« »Nein.«", ["»Ja.«", "»Nein.«"]],
        ["Er rief. »Komm!« Dann.", ["Er rief.", "»Komm!«", "Dann."]],
        ["«Sí.» «No.» ¿Qué? ¡Ya!", ["«Sí.»", "«No.»", "¿Qué?", "¡Ya!"]],
        ["「はい。」「いいえ。」", ["「はい。」", "「いいえ。」"]],
        ["“Yes.” “No.”", ["“Yes.”", "“No.”"]],
        ['"Yes." "No."', ['"Yes."', '"No."']],
        ["“Stop.” (He left.) Bye.", ["“Stop.”", "(He left.)", "Bye."]],
        ["It was done.\n» Ja.", ["It was done.", "» Ja."]],
    ])("splits %j", (text, expected) => {
        expect(splitSentences(text)).toEqual(expected);
    });

    it("finishes a long run of closing marks quickly", () => {
        const start = performance.now();
        splitSentences(`A. ${"» ".repeat(40_000)}${'"'.repeat(40_000)}a`);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
