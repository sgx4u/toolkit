import { describe, expect, it } from "vitest";
import { isPlural } from "../is-plural/is-plural.js";
import { isSingular } from "../is-singular/is-singular.js";
import { singularize } from "../singularize/singularize.js";
import { pluralize } from "./pluralize.js";

const nounPairs = [
    ["cat", "cats"],
    ["city", "cities"],
    ["bus", "buses"],
    ["person", "people"],
    ["child", "children"],
    ["mouse", "mice"],
    ["goose", "geese"],
    ["go", "goes"],
    ["foot", "feet"],
    ["tooth", "teeth"],
    ["man", "men"],
    ["woman", "women"],
    ["index", "indexes"],
    ["octopus", "octopuses"],
] as const;

const uncountableNouns = [
    "sheep",
    "series",
    "species",
    "information",
    "rice",
    "money",
    "news",
    "data",
] as const;

describe("pluralize", () => {
    it.each(nounPairs)(
        "inflects %s and %s and round-trips",
        (singular, plural) => {
            expect(pluralize(singular)).toBe(plural);
            expect(pluralize({ text: singular, count: 2 })).toBe(plural);
            expect(pluralize({ text: singular, count: 1 })).toBe(singular);
            expect(pluralize({ text: plural, count: 1 })).toBe(singular);
            expect(singularize(pluralize(singular))).toBe(singular);
            expect(pluralize(singularize(plural))).toBe(plural);
            expect(isPlural(plural)).toBe(true);
            expect(isSingular(plural)).toBe(false);
            expect(isPlural(singular)).toBe(false);
            expect(isSingular(singular)).toBe(true);
        },
    );

    it.each(uncountableNouns)(
        "keeps uncountable %s and treats it as both",
        (noun) => {
            expect(pluralize(noun)).toBe(noun);
            expect(pluralize({ text: noun, count: 1 })).toBe(noun);
            expect(singularize(pluralize(noun))).toBe(noun);
            expect(pluralize(singularize(noun))).toBe(noun);
            expect(isPlural(noun)).toBe(true);
            expect(isSingular(noun)).toBe(true);
        },
    );

    it("writes the plural of datum as data", () => {
        expect(pluralize("datum")).toBe("data");
        expect(pluralize({ text: "datum", count: 1 })).toBe("datum");
        expect(isPlural("datum")).toBe(false);
    });

    it("is singular only for a count of 1 or -1", () => {
        expect(pluralize("")).toBe("");
        expect(pluralize("city")).toBe("cities");
        expect(pluralize({ text: "cat", count: 0 })).toBe("cats");
        expect(pluralize({ text: "cat", count: -1 })).toBe("cat");
        expect(pluralize({ text: "cat", count: Number.NaN })).toBe("cats");
        expect(pluralize({ text: "cat", count: 1.5 })).toBe("cats");
        expect(pluralize({ text: "cat", count: -1.5 })).toBe("cats");
        expect(pluralize({ text: "cat", count: 2.9 })).toBe("cats");
    });

    it("handles emoji, combining marks, CRLF and lone surrogates", () => {
        expect(pluralize("👨‍👩‍👧")).toBe("👨\u200d👩\u200d👧s");
        expect(pluralize("e\u0301")).toBe("e\u0301s");
        expect(pluralize("مرحبا")).toBe("مرحباs");
        expect(pluralize("你好")).toBe("你好s");
        expect(pluralize("a\r\nb")).toBe("a\r\nbs");
        expect(pluralize("\uD800")).toBe("\uD800s");
    });

    it.each([
        { text: "CAT", expected: "CATS" },
        { text: "Cat", expected: "Cats" },
        { text: "box", expected: "boxes" },
        { text: "church", expected: "churches" },
        { text: "day", expected: "days" },
        { text: "children", expected: "children" },
        { text: "people", expected: "people" },
        { text: "knife", expected: "knives" },
        { text: "wolf", expected: "wolves" },
        { text: "analysis", expected: "analyses" },
        { text: "criterion", expected: "criteria" },
        { text: "potato", expected: "potatoes" },
        { text: "quiz", expected: "quizzes" },
        { text: "status", expected: "statuses" },
        { text: "movie", expected: "movies" },
        { text: "matrix", expected: "matrices" },
        { text: "iPhone", expected: "iPhones" },
        { text: "Hello World", expected: "Hello Worlds" },
        { text: "Man", expected: "Men" },
        { text: "nucleus", expected: "nuclei" },
        { text: "İstanbul", expected: "İstanbuls" },
        { text: "fireman", expected: "firemen" },
        { text: "Doberman", expected: "Dobermans" },
        { text: "human", expected: "humans" },
        { text: "cacti", expected: "cacti" },
        { text: "persons", expected: "people" },
    ])("pluralizes $text as $expected", ({ text, expected }) => {
        expect(pluralize(text)).toBe(expected);
    });

    it.each([
        ["API", "APIs"],
        ["URL", "URLs"],
        ["ID", "IDs"],
        ["PDF", "PDFs"],
        ["MP3", "MP3s"],
        ["SMS", "SMSes"],
        ["APIs", "APIs"],
        ["software", "software"],
        ["feedback", "feedback"],
        ["metadata", "metadata"],
        ["Chinese", "Chinese"],
        ["Japanese", "Japanese"],
        ["Swiss", "Swiss"],
        ["mother-in-law", "mothers-in-law"],
        ["mothers-in-law", "mothers-in-law"],
        ["passer-by", "passers-by"],
        ["Editor-in-Chief", "Editors-in-Chief"],
        ["runner-up", "runners-up"],
        ["check-up", "check-ups"],
        ["soliloquy", "soliloquies"],
    ])("writes the plural of %s as %s", (text, expected) => {
        expect(pluralize(text)).toBe(expected);
    });

    it.each([
        ["IDs", "ID"],
        ["APIs", "API"],
        ["mothers-in-law", "mother-in-law"],
        ["soliloquies", "soliloquy"],
        ["Passers-by", "Passer-by"],
    ])("reads the singular of %s", (text, expected) => {
        expect(pluralize({ text, count: 1 })).toBe(expected);
    });

    it.each([
        ["cup of coffee", "cups of coffee"],
        ["a point of view", "a points of view"],
        ["chief of staff", "chiefs of staff"],
        ["man of war", "men of war"],
        ["Statue of Liberty", "Statues of Liberty"],
        ["CUP OF TEA", "CUPS OF TEA"],
        ["piece of information", "pieces of information"],
    ])("inflects the noun before of in %j", (text, plural) => {
        expect(pluralize(text)).toBe(plural);
        expect(pluralize(plural)).toBe(plural);
        expect(pluralize({ text: plural, count: 1 })).toBe(text);
        expect(isPlural(plural)).toBe(true);
    });

    it.each([
        ["box ", "boxes ", "box "],
        ["cat.", "cats.", "cat."],
        ["(dog)", "(dogs)", "(dog)"],
        ["city?!\n", "cities?!\n", "city?!\n"],
        ["Ph.D.", "Ph.D.s", "Ph.D."],
        [" ", " ", " "],
    ])("keeps what follows the noun in %j", (text, plural, singular) => {
        expect(pluralize(text)).toBe(plural);
        expect(singularize(plural.startsWith("Ph") ? text : plural)).toBe(
            singular,
        );
    });

    it.each(
        (
            "metropolis mantis penis testis ibis cannabis acropolis hubris " +
            "epidermis aegis marquis chamois precis proboscis glottis clematis " +
            "portcullis syphilis arthritis bronchitis necktie magpie auntie " +
            "hippie birdie sweetie collie sortie indie walkie-talkie flu tofu " +
            "tiramisu sudoku couscous thermos sassafras gravitas subconscious " +
            "gumshoe pickaxe spinach cosmos"
        ).split(" "),
    )("reads %s as a singular that survives the plural", (noun) => {
        expect(singularize(noun)).toBe(noun);
        expect(singularize(pluralize(noun))).toBe(noun);
        expect(isSingular(noun)).toBe(true);
    });

    it.each([
        ["cirrhoses", "cirrhosis"],
        ["hypnoses", "hypnosis"],
        ["neuroses", "neurosis"],
        ["roses", "rose"],
        ["doses", "dose"],
        ["gasps", "gasp"],
        ["gases", "gas"],
    ])("reads %s as the plural of %s", (plural, singular) => {
        expect(singularize(plural)).toBe(singular);
    });

    it("reads a very long compound without overflowing the stack", () => {
        const tails = "-in-law".repeat(15_000);
        expect(pluralize(`mother${tails}`)).toBe(`mothers${tails}`);
        expect(singularize(`mothers${tails}`)).toBe(`mother${tails}`);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "cat", count: 2 });
        expect(pluralize(input)).toBe("cats");
        expect(input).toEqual({ text: "cat", count: 2 });
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(pluralize(text)).toBe(`${text}s`);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each([
        ["REST API", "REST APIs"],
        ["PDF URL", "PDF URLs"],
        ["air traffic", "air traffic"],
        ["customer feedback", "customer feedback"],
        ["innocent passer-by", "innocent passers-by"],
        ["passerby", "passersby"],
        ["Passerby", "Passersby"],
        ["city bus", "city buses"],
        ["still life", "still lifes"],
    ])("reads the last word of %j", (text, plural) => {
        expect(pluralize(text)).toBe(plural);
        expect(pluralize(plural)).toBe(plural);
        expect(pluralize({ text: plural, count: 1 })).toBe(text);
    });

    it("adds s after a hard ch and leaves a possessive", () => {
        for (const word of [
            "patriarch",
            "matriarch",
            "oligarch",
            "eunuch",
            "hierarch",
            "loch",
            "conch",
            "Czech",
            "biotech",
        ]) {
            expect(pluralize(word)).toBe(`${word}s`);
            expect(pluralize(`${word}s`)).toBe(`${word}s`);
            expect(pluralize({ text: `${word}s`, count: 1 })).toBe(word);
        }
        expect(pluralize("McDonald's")).toBe("McDonald's");
        expect(pluralize("child’s")).toBe("child’s");
    });
});

describe("pluralize with common words", () => {
    it.each(
        (
            "cross:crosses couch:couches nemesis:nemeses sis:sises " +
            "deliveryman:deliverymen draftsman:draftsmen " +
            "longshoreman:longshoremen frontiersman:frontiersmen " +
            "waterman:watermen garbageman:garbagemen " +
            "newspaperman:newspapermen sheepman:sheepmen " +
            "human:humans german:germans talisman:talismans " +
            "superhero:superheroes addendum:addenda stratum:strata " +
            "quantum:quanta larva:larvae locus:loci sheaf:sheaves " +
            "testis:testes MCU:MCUs TPU:TPUs IMU:IMUs OS:OSes " +
            "subspecies:subspecies police:police cattle:cattle " +
            "fracas:fracases caries:caries scabies:scabies " +
            "gateman:gatemen binman:binmen trashman:trashmen " +
            "defenseman:defensemen clubman:clubmen policewoman:policewomen " +
            "nonhuman:nonhumans shaman:shamans Newman:Newmans " +
            "specimen:specimens abdomen:abdomens regimen:regimens " +
            "headscarf:headscarves submatrix:submatrices " +
            "cyanobacterium:cyanobacteria " +
            "CTO:CTOs JPEG:JPEGs JSON:JSONs EV:EVs SME:SMEs " +
            "catfish:catfish spyware:spyware spacecraft:spacecraft " +
            "reindeer:reindeer GHz:GHz biceps:biceps"
        ).split(" "),
    )("pluralizes %s once", (pair) => {
        const [singular, plural] = pair.split(":") as [string, string];
        expect(pluralize(singular)).toBe(plural);
        expect(pluralize(plural)).toBe(plural);
        expect(pluralize({ text: plural, count: 1 })).toBe(singular);
    });

    it.each([
        ["boys'", "boys'"],
        ["SUV", "SUVs"],
        ["UAV", "UAVs"],
    ])("writes the plural of %s as %s", (word, plural) => {
        expect(pluralize(word)).toBe(plural);
    });

    it.each([
        ["standby", "standbys"],
        ["flyby", "flybys"],
        ["layby", "laybys"],
        ["drive-by", "drive-bys"],
        ["lay-by", "lay-bys"],
        ["Standby", "Standbys"],
        ["corpus", "corpuses"],
    ])("pluralizes %s once", (singular, plural) => {
        expect(pluralize(singular)).toBe(plural);
        expect(pluralize({ text: plural, count: 1 })).toBe(singular);
    });

    it("keeps a second plural and reads it as plural", () => {
        for (const word of ["corpora", "minima", "maxima", "spectra"]) {
            expect(pluralize(word)).toBe(word);
        }
        expect(pluralize("graffiti")).toBe("graffiti");
        expect(pluralize("baby")).toBe("babies");
        expect(pluralize("lullaby")).toBe("lullabies");
    });

    it.each(
        (
            "jeans pajamas pyjamas pliers tweezers tongs binoculars debris " +
            "tennis kudos"
        ).split(" "),
    )("keeps %s, which has no other form", (word) => {
        expect(pluralize(word)).toBe(word);
        expect(singularize(word)).toBe(word);
    });

    it("adds a small s to dotted capitals", () => {
        for (const word of ["M.D.", "B.A.", "U.K.", "M.D"]) {
            expect(pluralize(word)).toBe(`${word}s`);
            expect(singularize(`${word}s`)).toBe(word);
        }
    });

    it.each([
        ["B.S", "B.Ses"],
        ["the U.S", "the U.Ses"],
        ["UX", "UXes"],
        ["NZ", "NZes"],
    ])("keeps the last capital of %s", (singular, plural) => {
        expect(singularize(singular)).toBe(singular);
        expect(isSingular(singular)).toBe(true);
        expect(pluralize(singular)).toBe(plural);
        expect(pluralize(plural)).toBe(plural);
        expect(singularize(plural)).toBe(singular);
    });

    it.each([
        ["Still Life", "Still Lifes"],
        ["BlueTooth", "BlueTooths"],
        ["Drive-By", "Drive-Bys"],
    ])("reads the lookalike %s in capitals", (singular, plural) => {
        expect(pluralize(singular)).toBe(plural);
        expect(singularize(plural)).toBe(singular);
    });

    it("adds a small s to a lone capital vowel", () => {
        expect(pluralize("grade A")).toBe("grade As");
        expect(pluralize("E")).toBe("Es");
    });
});
