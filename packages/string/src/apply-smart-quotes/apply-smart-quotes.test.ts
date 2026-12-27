import { describe, expect, it } from "vitest";
import { normalizePunctuation } from "../normalize-punctuation/normalize-punctuation.js";
import { applySmartQuotes } from "./apply-smart-quotes.js";

describe("applySmartQuotes", () => {
    it("curls quotes, apostrophes, dashes and ellipses", () => {
        expect(applySmartQuotes('"x"')).toBe("“x”");
        expect(applySmartQuotes("'x'")).toBe("‘x’");
        expect(applySmartQuotes("don't")).toBe("don’t");
        expect(applySmartQuotes("the 90's")).toBe("the 90’s");
        expect(applySmartQuotes("'90s")).toBe("’90s");
        expect(applySmartQuotes("---")).toBe("—");
        expect(applySmartQuotes("--")).toBe("–");
        expect(applySmartQuotes("...")).toBe("…");
        expect(applySmartQuotes('She said, "It\'s fine."')).toBe(
            "She said, “It’s fine.”",
        );
        expect(applySmartQuotes('""')).toBe("””");
        expect(applySmartQuotes('"-"')).toBe("”-“");
        expect(applySmartQuotes("Wait...'tis the season")).toBe(
            "Wait…’tis the season",
        );
        expect(applySmartQuotes("Wait…'tis the season")).toBe(
            "Wait…’tis the season",
        );
        expect(applySmartQuotes('Wait..."tis')).toBe("Wait…”tis");
    });

    it("curls every decade apostrophe and nested quote in a string", () => {
        expect(applySmartQuotes("the '90s and '80s")).toBe("the ’90s and ’80s");
        expect(applySmartQuotes("'90s and '80s")).toBe("’90s and ’80s");
        expect(applySmartQuotes("the '90's and '80's")).toBe(
            "the ’90’s and ’80’s",
        );
        expect(applySmartQuotes(`say "'hello'" and "'goodbye'"`)).toBe(
            "say “‘hello’” and “‘goodbye’”",
        );
        expect(applySmartQuotes(`"'Tis" and "'Twas"`)).toBe(
            "“‘Tis” and “‘Twas”",
        );
    });

    it("opens a leading quote before punctuation that a word follows", () => {
        expect(applySmartQuotes('"-foo"')).toBe("“-foo”");
        expect(applySmartQuotes("'-foo")).toBe("‘-foo");
        expect(applySmartQuotes('"')).toBe("“");
    });

    it("leaves typographic text unchanged", () => {
        expect(applySmartQuotes("“already”")).toBe("“already”");
        expect(applySmartQuotes(applySmartQuotes('"x" -- y...'))).toBe(
            applySmartQuotes('"x" -- y...'),
        );
    });

    it("does not restore dashes through normalizePunctuation", () => {
        expect(normalizePunctuation(applySmartQuotes('"x"'))).toBe('"x"');
        expect(normalizePunctuation(applySmartQuotes("..."))).toBe("...");
        expect(normalizePunctuation(applySmartQuotes("---"))).toBe("-");
        expect(normalizePunctuation(applySmartQuotes("--"))).toBe("-");
    });

    it.each([
        [`she said—"Ça va"`, "she said—“Ça va”"],
        [`"'Été' indien," il dit.`, "“‘Été’ indien,” il dit."],
        [`"(émile)" said`, "“(émile)” said"],
        ["'sécurité' first", "‘sécurité’ first"],
        ["'sûr'", "‘sûr’"],
        [`"[État]"`, "“[État]”"],
        [`"Ωmega" and "Мир"`, "“Ωmega” and “Мир”"],
        [`"_name_"`, "“_name_”"],
    ])("curls the quotes beside any letter in %s", (text, curled) => {
        expect(applySmartQuotes(text)).toBe(curled);
    });

    it.each([
        ["'42' is the answer", "‘42’ is the answer"],
        ["He typed '100' twice", "He typed ‘100’ twice"],
        ["In '2024', we grew.", "In ‘2024’, we grew."],
        ["'10%' off", "‘10%’ off"],
        ["the class of '99", "the class of ’99"],
        ["in '99, and the '80s", "in ’99, and the ’80s"],
    ])("curls the quotes around the number in %s", (text, curled) => {
        expect(applySmartQuotes(text)).toBe(curled);
    });

    it.each([
        [`'"Hi," he said'`, "‘“Hi,” he said’"],
        [`a—'b'`, "a—‘b’"],
        [`'s fine`, "’s fine"],
        [`'.`, "’."],
    ])("curls %j", (text, expected) => {
        expect(applySmartQuotes(text)).toBe(expected);
    });
});
