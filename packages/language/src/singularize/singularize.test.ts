import { describe, expect, it } from "vitest";
import { isSingular } from "../is-singular/is-singular.js";
import { pluralize } from "../pluralize/pluralize.js";
import { singularize } from "./singularize.js";

describe("singularize", () => {
    it("singularizes irregulars and regulars", () => {
        expect(singularize("cities")).toBe("city");
        expect(singularize("buses")).toBe("bus");
        expect(singularize("people")).toBe("person");
        expect(singularize("children")).toBe("child");
        expect(singularize("mice")).toBe("mouse");
        expect(singularize("geese")).toBe("goose");
        expect(singularize("women")).toBe("woman");
        expect(singularize("data")).toBe("data");
        expect(singularize("userData")).toBe("userData");
        expect(singularize("user_data")).toBe("user_data");
        expect(singularize("indexes")).toBe("index");
        expect(singularize("octopuses")).toBe("octopus");
        expect(singularize("sheep")).toBe("sheep");
        expect(singularize("bus")).toBe("bus");
        expect(singularize("")).toBe("");
    });

    it("handles emoji, combining marks, CRLF and lone surrogates", () => {
        expect(singularize("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(singularize("e\u0301")).toBe("e\u0301");
        expect(singularize("مرحبا")).toBe("مرحبا");
        expect(singularize("你好")).toBe("你好");
        expect(singularize("a\r\nb")).toBe("a\r\nb");
        expect(singularize("\uD800")).toBe("\uD800");
    });

    it.each([
        { text: "mans", expected: "man" },
        { text: "persons", expected: "person" },
        { text: "wolfs", expected: "wolf" },
        { text: "CATS", expected: "CAT" },
        { text: "boxes", expected: "box" },
        { text: "churches", expected: "church" },
        { text: "days", expected: "day" },
        { text: "lies", expected: "lie" },
        { text: "knives", expected: "knife" },
        { text: "wolves", expected: "wolf" },
        { text: "analyses", expected: "analysis" },
        { text: "criteria", expected: "criterion" },
        { text: "quizzes", expected: "quiz" },
        { text: "wives", expected: "wife" },
        { text: "tennis", expected: "tennis" },
        { text: "houses", expected: "house" },
        { text: "movies", expected: "movie" },
        { text: "shoes", expected: "shoe" },
        { text: "uses", expected: "use" },
        { text: "status", expected: "status" },
        { text: "statuses", expected: "status" },
        { text: "viruses", expected: "virus" },
        { text: "menus", expected: "menu" },
        { text: "indices", expected: "index" },
        { text: "yes", expected: "yes" },
        { text: "iPhones", expected: "iPhone" },
        { text: "nuclei", expected: "nucleus" },
        { text: "cacti", expected: "cactus" },
        { text: "firemen", expected: "fireman" },
        { text: "caches", expected: "cache" },
        { text: "headaches", expected: "headache" },
        { text: "coaches", expected: "coach" },
    ])("singularizes $text as $expected", ({ text, expected }) => {
        expect(singularize(text)).toBe(expected);
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = `${"a".repeat(99_999)}s`;
        const started = Date.now();
        expect(singularize(text)).toBe("a".repeat(99_999));
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("keeps the e of nouns in -che, -oe, -sse, -xe and -ie", () => {
        for (const word of (
            "cloche douche ceviche pastiche cartouche gouache microfiche backhoe " +
            "mistletoe lacrosse bouillabaisse hoagie cabbie overuse"
        ).split(" ")) {
            expect(singularize(`${word}s`)).toBe(word);
            expect(pluralize(word)).toBe(`${word}s`);
        }
    });

    it("reads the plural of a noun in -se or -xe that is not one in -sis", () => {
        for (const word of (
            "dose overdose underdose megadose nose bluenose rose primrose " +
            "tuberose hose firehose pantyhose pose purpose compose oppose " +
            "expose dispose impose enclose disclose close repose suppose " +
            "propose transpose juxtapose glucose sucrose fructose lactose " +
            "maltose dextrose cellulose ribose galactose mannose xylose " +
            "triose tetrose heptose cellobiose furanose pyranose pentose " +
            "hexose goose moose noose gloss prose verse purse nurse horse " +
            "course house warehouse greenhouse mouse blouse spouse pause " +
            "clause cause pulse impulse phrase phase vase case chase cease " +
            "crease grease increase release disease purchase tease lease " +
            "collapse glimpse eclipse synapse corpse lapse sense tense " +
            "response cheese diocese manganese rise arise promise premise " +
            "franchise enterprise surprise exercise disguise cruise bruise " +
            "noise poise vise devise revise advise supervise improvise " +
            "chemise valise mortise tortoise porpoise turquoise paradise " +
            "expertise demise incise excise despise comprise compromise " +
            "sunrise praise raise chaise mayonnaise malaise appraise cerise " +
            "remise deluxe luxe pickaxe poleaxe battleaxe broadaxe"
        ).split(" ")) {
            expect(singularize(pluralize(word))).toBe(word);
        }
    });

    it("leaves a possessive as it is", () => {
        expect(singularize("McDonald's")).toBe("McDonald's");
        expect(singularize("child’s")).toBe("child’s");
        expect(singularize("the CHILD'S")).toBe("the CHILD'S");
    });
});

describe("singularize with common words", () => {
    it.each(
        (
            "crosses:cross couches:couch annexes:annex marches:march " +
            "pinches:pinch masses:mass mommies:mommy besties:bestie " +
            "onesies:onesie softies:softie porkpies:porkpie " +
            "cayuses:cayuse pekoes:pekoe nemeses:nemesis " +
            "metastases:metastasis mitoses:mitosis meioses:meiosis " +
            "stenoses:stenosis scolioses:scoliosis lordoses:lordosis " +
            "exegeses:exegesis catharses:catharsis apoptoses:apoptosis " +
            "ketoses:ketosis acidoses:acidosis phagocytoses:phagocytosis " +
            "halitoses:halitosis silicoses:silicosis " +
            "mononucleoses:mononucleosis amniocenteses:amniocentesis " +
            "anastomoses:anastomosis biases:bias cosmoses:cosmos " +
            "summonses:summons biogases:biogas clitorises:clitoris " +
            "bases:base doses:dose noses:nose roses:rose closes:close " +
            "purposes:purpose purchases:purchase spheres:sphere " +
            "gurus:guru jujus:juju impromptus:impromptu MCUs:MCU " +
            "TPUs:TPU IMUs:IMU OSes:OS psis:psi addenda:addendum " +
            "errata:erratum quanta:quantum symposia:symposium foci:focus " +
            "sheaves:sheaf testes:testis polyhedra:polyhedron " +
            "superheroes:superhero deliverymen:deliveryman"
        ).split(" "),
    )("reads %s", (pair) => {
        const [plural, singular] = pair.split(":") as [string, string];
        expect(singularize(plural)).toBe(singular);
    });

    it.each([
        ["boys'", "boys'"],
        ["the boys’", "the boys’"],
        ["'boys'", "'boy'"],
        ["iOS", "iOS"],
        ["macOS", "macOS"],
        ["monies", "money"],
        ["gasses", "gas"],
        ["busses", "bus"],
        ["focusses", "focus"],
        ["plusses", "plus"],
        ["Nucleuses", "Nucleus"],
        ["file(s)", "file"],
        ["item(es).", "item."],
        ["FILE(S)", "FILE"],
        ["class(es) of pupils", "class of pupils"],
        ["(file)", "(file)"],
    ])("turns %s into %s", (word, singular) => {
        expect(singularize(word)).toBe(singular);
    });

    it.each(["boys' ", "boys',", "boys'.", "the boys’!", "(boys')?"])(
        "keeps the possessive in %j",
        (text) => {
            expect(singularize(text)).toBe(text);
        },
    );

    it("reads a quoted word before punctuation", () => {
        expect(singularize("the 'boys',")).toBe("the 'boy',");
        expect(singularize("('boys')")).toBe("('boy')");
    });

    it("reads miseries as a plural of misery", () => {
        expect(singularize("miseries")).toBe("misery");
        expect(singularize("commiseries")).toBe("commisery");
        expect(singularize("miniseries")).toBe("miniseries");
    });

    it.each([
        ["nurseries", "nursery"],
        ["brasseries", "brasserie"],
        ["patisseries", "patisserie"],
        ["rotisseries", "rotisserie"],
    ])("reads %s, which only ends like series, as a plural", (plural, noun) => {
        expect(singularize(plural)).toBe(noun);
        expect(pluralize(noun)).toBe(plural);
        expect(pluralize(plural)).toBe(plural);
        expect(isSingular(plural)).toBe(false);
    });

    it("keeps the s of rarer singular nouns in -is", () => {
        for (const word of [
            "amaryllis",
            "dais",
            "digitalis",
            "epiglottis",
            "lapis",
            "orchis",
            "proglottis",
        ]) {
            expect(singularize(word)).toBe(word);
            expect(singularize(`${word}es`)).toBe(word);
        }
    });
});

describe("acronyms joined with a symbol", () => {
    it.each([
        ["Q&A", "Q&As"],
        ["R&D", "R&Ds"],
        ["M&S", "M&Ses"],
        ["CI/CD", "CI/CDs"],
        ["TCP/IP", "TCP/IPs"],
    ])("keeps %s whole", (singular, plural) => {
        expect(pluralize(singular)).toBe(plural);
        expect(pluralize(plural)).toBe(plural);
        expect(singularize(plural)).toBe(singular);
        expect(singularize(singular)).toBe(singular);
        expect(isSingular(singular)).toBe(true);
    });

    it("reads words in capitals as shouted words", () => {
        expect(pluralize("CAT/DOG")).toBe("CAT/DOGS");
        expect(singularize("CATS/DOGS")).toBe("CATS/DOG");
    });
});

describe("phrases with out of", () => {
    it.each([
        ["out of stock item", "out of stock items"],
        ["Out of office reply", "Out of office replies"],
        ["out of date cup of coffee", "out of date cups of coffee"],
        ["layout of a page", "layouts of a page"],
    ])("inflects the noun of %s", (singular, plural) => {
        expect(pluralize(singular)).toBe(plural);
        expect(singularize(plural)).toBe(singular);
    });
});

describe("common acronyms with a vowel", () => {
    it.each([
        "CLI",
        "JIT",
        "OCR",
        "SRE",
        "UDP",
        "UK",
        "UN",
        "UPI",
        "CIA",
        "CPA",
        "DNA",
        "DOI",
        "DPI",
        "IMEI",
        "RNA",
        "SDE",
    ])("adds a small s to %s", (acronym) => {
        expect(pluralize(acronym)).toBe(`${acronym}s`);
        expect(singularize(`${acronym}s`)).toBe(acronym);
    });
});
