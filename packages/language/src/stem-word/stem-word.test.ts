import { describe, expect, it } from "vitest";
import { stemWord } from "./stem-word.js";

describe("stemWord", () => {
    it("stems published Porter2 samples", () => {
        expect(stemWord("consigned")).toBe("consign");
        expect(stemWord("consigning")).toBe("consign");
        expect(stemWord("consignment")).toBe("consign");
        expect(stemWord("consistency")).toBe("consist");
        expect(stemWord("knackeries")).toBe("knackeri");
        expect(stemWord("knavery")).toBe("knaveri");
        expect(stemWord("hopping")).toBe("hop");
        expect(stemWord("running")).toBe("run");
        expect(stemWord("sky")).toBe("sky");
        expect(stemWord("skies")).toBe("sky");
        expect(stemWord("dying")).toBe("die");
        expect(stemWord("news")).toBe("news");
        expect(stemWord("as")).toBe("as");
        expect(stemWord("agreement")).toBe("agreement");
        expect(stemWord("relational")).toBe("relat");
        expect(stemWord("generate")).toBe("generat");
        expect(stemWord("general")).toBe("general");
        expect(stemWord("'prefixed")).toBe("prefix");
        expect(stemWord("how's")).toBe("how");
        expect(stemWord("played")).toBe("play");
        expect(stemWord("troubled")).toBe("troubl");
        expect(stemWord("controll")).toBe("control");
        expect(stemWord("roll")).toBe("roll");
    });

    it.each([
        ["civilization", "civil"],
        ["conversational", "convers"],
        ["bashfulness", "bash"],
        ["boisterousness", "boister"],
        ["combativeness", "combat"],
        ["additional", "addit"],
        ["entomologist", "entomolog"],
        ["breathlessly", "breathless"],
        ["anciently", "ancient"],
        ["abbreviation", "abbrevi"],
        ["cannibalism", "cannib"],
        ["acrimoniously", "acrimoni"],
        ["balefully", "bale"],
        ["montmorenci", "montmor"],
        ["abominably", "abomin"],
        ["proselytizer", "proselyt"],
        ["administrator", "administr"],
        ["abnormally", "abnorm"],
        ["admirably", "admir"],
        ["archaeology", "archaeolog"],
        ["abjectly", "abject"],
        ["demoralize", "demor"],
        ["certificate", "certif"],
        ["accusative", "accus"],
        ["allegorical", "allegor"],
        ["abjectness", "abject"],
        ["baleful", "bale"],
        ["abasement", "abas"],
        ["abbominable", "abbomin"],
        ["accessible", "access"],
        ["abeyance", "abey"],
        ["abhorrence", "abhorr"],
        ["abandonment", "abandon"],
        ["abundant", "abund"],
        ["abatement", "abat"],
        ["anglicanism", "anglican"],
        ["abdicate", "abdic"],
        ["ability", "abil"],
        ["abstemious", "abstemi"],
        ["abortive", "abort"],
        ["anatomize", "anatom"],
        ["accession", "access"],
        ["abdication", "abdic"],
        ["abdominal", "abdomin"],
        ["absolver", "absolv"],
        ["adriatic", "adriat"],
        ["butcheed", "butche"],
        ["abstractedly", "abstract"],
        ["accordingly", "accord"],
        ["abilities", "abil"],
        ["accompanied", "accompani"],
        ["actresses", "actress"],
        ["acrimonious", "acrimoni"],
        ["accompanying", "accompani"],
        ["ampthill", "ampthil"],
        ["abase", "abas"],
        ["inning", "inning"],
        ["herring", "herring"],
        ["proceed", "proceed"],
        ["exceed", "exceed"],
        ["succeeded", "succeed"],
        ["past", "past"],
        ["added", "add"],
        ["ebbing", "ebb"],
        ["tying", "tie"],
        ["cries", "cri"],
        ["ties", "tie"],
        ["gas", "gas"],
        ["this", "this"],
        ["yes", "yes"],
        ["youth", "youth"],
        ["sayings", "say"],
        ["apology", "apolog"],
        ["geology", "geolog"],
        ["hoping", "hope"],
        ["at", "at"],
        ["bed", "bed"],
        ["sing", "sing"],
    ])("stems %s to %s, as the official word list does", (word, stem) => {
        expect(stemWord(word)).toBe(stem);
    });

    it("lower-cases and keeps an empty result empty", () => {
        expect(stemWord("Running")).toBe("run");
        expect(stemWord("constructor")).toBe("constructor");
        expect(stemWord("")).toBe("");
        expect(stemWord("a")).toBe("a");
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(stemWord(`run${"n".repeat(100_000)}`)).toBe(
            `run${"n".repeat(100_000)}`,
        );
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("reads a curly apostrophe and a decomposed accent", () => {
        expect(stemWord("dog’s")).toBe("dog");
        expect(stemWord("children’s")).toBe("children");
        expect(stemWord("café".normalize("NFD"))).toBe("café");
    });
});
