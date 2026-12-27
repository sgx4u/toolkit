import { describe, expect, it } from "vitest";
import { isPlural } from "../is-plural/is-plural.js";
import { isSingular } from "../is-singular/is-singular.js";
import { pluralize } from "../pluralize/pluralize.js";
import { singularize } from "../singularize/singularize.js";

/** Singular and plural. */
const changing: [string, string][] = [
    ["zip-tie", "zip-ties"],
    ["bow-tie", "bow-ties"],
    ["mince-pie", "mince-pies"],
    ["white-lie", "white-lies"],
    ["walkie-talkie", "walkie-talkies"],
    ["t-shirt", "t-shirts"],
    ["x-ray", "x-rays"],
    ["x-axis", "x-axes"],
    ["ex-wife", "ex-wives"],
    ["pop-quiz", "pop-quizzes"],
    ["one-half", "one-halves"],
    ["great-grandchild", "great-grandchildren"],
    ["by-election", "by-elections"],
    ["drive-in", "drive-ins"],
    ["grown-up", "grown-ups"],
    ["co-op", "co-ops"],
    ["has-been", "has-beens"],
    ["merry-go-round", "merry-go-rounds"],
    ["forget-me-not", "forget-me-nots"],
    ["to-do", "to-dos"],
    ["yo-yo", "yo-yos"],
    ["no-no", "no-nos"],
    ["hi-fi", "hi-fis"],
    ["so-and-so", "so-and-sos"],
    ["lean-to", "lean-tos"],
    ["e-bus", "e-buses"],
    ["drive-by", "drive-bys"],
    ["stand-by", "stand-bys"],
    ["mother-in-law", "mothers-in-law"],
    ["editor-in-chief", "editors-in-chief"],
    ["passer-by", "passers-by"],
    ["runner-up", "runners-up"],
    ["Zip-Tie", "Zip-Ties"],
    ["ZIP-TIE", "ZIP-TIES"],
    ["e-CV", "e-CVs"],
    ["USB-C", "USB-Cs"],
    ["MP-3", "MP-3s"],
    ["F-16", "F-16s"],
];

const unchanged = [
    "mini-series",
    "sub-species",
    "black-sheep",
    "red-deer",
    "miniseries",
    "webseries",
    "docuseries",
    "superspecies",
    "blacksheep",
    "rockfish",
    "roe-deer",
    "misinformation",
    "king-salmon",
    "faux-pas",
];

/** Words that end in `s` and take `es`. */
const endingInS = ["tear-gas", "zoom-lens", "world-atlas", "anti-bias"];

describe("hyphenated and compound nouns", () => {
    it.each(changing)("inflects %s and %s", (singular, plural) => {
        expect(pluralize(singular)).toBe(plural);
        expect(pluralize(plural)).toBe(plural);
        expect(singularize(plural)).toBe(singular);
        expect(singularize(singular)).toBe(singular);
        expect(isSingular(singular)).toBe(true);
        expect(isPlural(plural)).toBe(true);
    });

    it.each(unchanged)("keeps %s", (word) => {
        expect(pluralize(word)).toBe(word);
        expect(singularize(word)).toBe(word);
        expect(isSingular(word)).toBe(true);
        expect(isPlural(word)).toBe(true);
    });

    it.each(endingInS)("reads %s as a singular", (word) => {
        expect(singularize(word)).toBe(word);
        expect(isSingular(word)).toBe(true);
        expect(pluralize(word)).toBe(`${word}es`);
        expect(singularize(`${word}es`)).toBe(word);
    });

    it("keeps DOS and reads short plurals alone", () => {
        expect(singularize("DOS")).toBe("DOS");
        expect(singularize("dos")).toBe("do");
        expect(pluralize("DOS")).toBe("DOSes");
    });
});
