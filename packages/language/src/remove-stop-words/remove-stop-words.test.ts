import { describe, expect, it } from "vitest";
import { removeStopWords } from "./remove-stop-words.js";

describe("removeStopWords", () => {
    it("drops stop words of the chosen language", () => {
        expect(removeStopWords("the cat and the hat")).toBe("cat hat");
        expect(removeStopWords({ text: "le chat", locale: "fr" })).toBe("chat");
        expect(removeStopWords({ text: "the cat", locale: "xx" })).toBe(
            "the cat",
        );
        expect(removeStopWords("")).toBe("");
        expect(removeStopWords({ text: "der Hund", locale: "de" })).toBe(
            "Hund",
        );
        expect(
            removeStopWords({ text: "यह एक किताब है", locale: "hi" }),
        ).toContain("किताब");
    });

    it("drops the elided article and the French stop words", () => {
        expect(removeStopWords({ text: "l'eau et le feu", locale: "fr" })).toBe(
            "eau feu",
        );
    });

    it("drops the French est, also after an apostrophe", () => {
        const text = "Le chat est noir, qu'est-ce que c'est";
        expect(removeStopWords({ text, locale: "fr" })).toBe("chat noir");
    });

    it("drops the French a and keeps as, the word for an ace", () => {
        const text = "Elle a mangé, il a un as";
        expect(removeStopWords({ text, locale: "fr" })).toBe("mangé as");
    });

    it("keeps a contraction as one word", () => {
        expect(removeStopWords("I don't see the cat’s hat, it’s late")).toBe(
            "see cat’s hat late",
        );
    });

    it("drops a stop word before an apostrophe in French and Italian", () => {
        expect(
            removeStopWords({ text: "l'homme et l’eau", locale: "fr" }),
        ).toBe("homme eau");
        expect(
            removeStopWords({ text: "dell'arte è aujourd'hui", locale: "it" }),
        ).toBe("arte aujourd'hui");
    });

    it("matches Russian words written with ё", () => {
        const text = "всё ещё неё её Ещё ёлка";
        expect(removeStopWords({ text, locale: "ru" })).toBe("ёлка");
    });

    it.each([
        ["d'accordo", "accordo"],
        ["quest'anno", "anno"],
        ["quell’uomo", "uomo"],
        ["tutt'altro", "altro"],
        ["anch'io", ""],
        ["neanch'io", ""],
        ["senz'altro", "altro"],
        ["quand'è", ""],
        ["quant'è", ""],
        ["gl'italiani", "italiani"],
        ["m'ha t'ho s'è v'è n'è", ""],
        ["sant'Anna", "sant'Anna"],
    ])("reads the Italian %s", (text, expected) => {
        expect(removeStopWords({ text, locale: "it" })).toBe(expected);
    });

    it("drops a shortened word before an apostrophe", () => {
        const text = "lorsqu'il puisqu’elle jusqu'au quelqu'un quoiqu'on";
        expect(removeStopWords({ text, locale: "fr" })).toBe("");
        expect(removeStopWords({ text: "jusqu'Orléans", locale: "fr" })).toBe(
            "Orléans",
        );
        expect(removeStopWords({ text: "com'è", locale: "it" })).toBe("");
    });

    it.each(["no", "nb", "nn-NO"])(
        "shares one Norwegian list for %s",
        (locale) => {
            expect(removeStopWords({ text: "jeg og hund", locale })).toBe(
                "hund",
            );
        },
    );

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "the cat" });
        expect(removeStopWords(input)).toBe("cat");
        expect(input).toEqual({ text: "the cat" });
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(removeStopWords(`${"the ".repeat(20_000)}cat`)).toBe("cat");
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("drops stop words typed with decomposed accents", () => {
        const text = "même le café était là".normalize("NFD");

        expect(removeStopWords({ text, locale: "fr" })).toBe(
            "café là".normalize("NFD"),
        );
        expect(
            removeStopWords({ text: "l’étais".normalize("NFD"), locale: "fr" }),
        ).toBe("");
    });
});
