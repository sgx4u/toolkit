import { describe, expect, it } from "vitest";
import { toTitleCase } from "./to-title-case.js";

describe("toTitleCase", () => {
    it("matches every example", () => {
        expect(toTitleCase("the lord of the rings")).toBe(
            "The Lord Of The Rings",
        );
        expect(
            toTitleCase({ text: "the lord of the rings", style: "apa" }),
        ).toBe("The Lord of the Rings");
        expect(toTitleCase("don't stop")).toBe("Don't Stop");
    });

    it("keeps APA and Chicago small words down and accepts a custom list", () => {
        expect(
            toTitleCase({ text: "a tale of two cities", style: "apa" }),
        ).toBe("A Tale of Two Cities");
        expect(
            toTitleCase({ text: "the lord of the rings", style: "chicago" }),
        ).toBe("The Lord of the Rings");
        expect(
            toTitleCase({
                text: "war of peace",
                style: "apa",
                smallWords: ["of"],
            }),
        ).toBe("War of Peace");
        expect(toTitleCase("rock’n’roll")).toBe("Rock’n’roll");
        expect(toTitleCase("a+b")).toBe("A+B");
        expect(toTitleCase("")).toBe("");
        expect(toTitleCase({ text: "istanbul", locale: "tr" })).toBe(
            "İstanbul",
        );
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toTitleCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toTitleCase("e\u0301")).toBe("E\u0301");
        expect(toTitleCase("foo\r\nbar")).toBe("Foo Bar");
        expect(toTitleCase("\uD800a")).toBe("\uD800A");
        expect(toTitleCase("مرحبا")).toBe("مرحبا");
        expect(toTitleCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toTitleCase({ text: "istanbul", locale: "en_US" })).toBe(
            "Istanbul",
        );
    });

    it("does not change a frozen arguments object or small-word list", () => {
        const smallWords = Object.freeze(["of"]);
        const input = Object.freeze({
            text: "war of peace",
            style: "apa" as const,
            smallWords,
        });

        expect(toTitleCase(input)).toBe("War of Peace");
        expect(smallWords).toEqual(["of"]);
        expect(input.text).toBe("war of peace");
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(toTitleCase(hostile).startsWith("A-A")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("writes one capital for a ligature", () => {
        expect(toTitleCase("the \uFB01nal \uFB02ight")).toBe(
            "The Final Flight",
        );
    });
});

describe("toTitleCase punctuation", () => {
    it.each([
        ["Spider-Man: no way home", "Spider-Man: No Way Home"],
        ["hello, world!", "Hello, World!"],
        ["the U.S.A. economy", "The U.S.A. Economy"],
        ["what (if) — “maybe”?", "What (if) — “Maybe”?"],
        ["a state-of-the-art car", "A State-of-the-Art Car"],
        ["...", "..."],
    ])("keeps the punctuation of %s", (text, title) => {
        expect(toTitleCase({ text, style: "apa" })).toBe(title);
    });

    it("writes whitespace and underscores as one space", () => {
        expect(toTitleCase("  foo_bar\t\n baz_ ")).toBe("Foo Bar Baz");
        expect(toTitleCase("__proto__")).toBe("Proto");
    });

    it.each([
        ["launch day🚀", "Launch Day🚀"],
        ["hello👋world", "Hello👋World"],
        ["東京tower and 東京Tower", "東京Tower And 東京Tower"],
        ["x²y", "X²Y"],
    ])("adds no space inside %s", (text, title) => {
        expect(toTitleCase(text)).toBe(title);
    });

    it("adds no space at an inner capital", () => {
        expect(toTitleCase("the iPhone and macOS")).toBe(
            "The Iphone And Macos",
        );
        expect(toTitleCase("McDonald's menu")).toBe("Mcdonald's Menu");
        expect(toTitleCase("XMLHttp caféBar mp3Player")).toBe(
            "Xmlhttp Cafébar Mp3player",
        );
        expect(toTitleCase("fooBar, bazQux")).toBe("Foobar, Bazqux");
        expect(toTitleCase({ text: "new iPhone!", keepCapitals: true })).toBe(
            "New iPhone!",
        );
    });
});

describe("toTitleCase with keepCapitals", () => {
    it("keeps words that have inner capitals", () => {
        const text = "the iPhone or MP3 of NASA and mcDonald's";

        expect(toTitleCase({ text, style: "apa", keepCapitals: true })).toBe(
            "The iPhone or MP3 of NASA and mcDonald's",
        );
        expect(toTitleCase("NASA launch")).toBe("Nasa Launch");
    });

    it.each([
        ["the 2nd of May", "The 2nd Of May"],
        ["the 1990s", "The 1990s"],
        ["mp3 player", "Mp3 Player"],
        ["version2Beta", "Version2beta"],
    ])("keeps the digits of %s beside their letters", (text, title) => {
        expect(toTitleCase(text)).toBe(title);
    });
});

describe("toTitleCase apostrophe after a digit", () => {
    it("keeps the apostrophe", () => {
        expect(toTitleCase("the 90's")).toBe("The 90's");
        expect(toTitleCase("the 90’S")).toBe("The 90’s");
    });
});

describe("toTitleCase apa conjunctions", () => {
    it("keeps so and yet lowercase", () => {
        const text = "small yet mighty, so it goes";

        expect(toTitleCase({ text, style: "apa" })).toBe(
            "Small yet Mighty, so It Goes",
        );
    });
});

describe("toTitleCase chicago titles (18th edition)", () => {
    it.each([
        "A Man from the City with a Hat",
        "Into the Woods over the Hill",
        "Stop If You Can So We Go Yet Again",
        "The Old Man and the Sea",
        "Of Mice and Men",
        "A Tale of Two Cities",
        "Gone with the Wind",
        "The Catcher in the Rye",
        "To Kill a Mockingbird",
        "The Lord of the Rings",
        "One Flew over the Cuckoo's Nest",
        "The Man Without Qualities",
        "Journey to the Center of the Earth",
        "Much Ado About Nothing",
        "Walking Through the Dark",
        "Kramer vs Kramer",
        "As I Lay Dying",
        "Life as We Know It",
        "Smells like Teen Spirit",
        "An Officer and a Gentleman",
        "What Is It Good For",
        "Neither Here nor There",
        "Poor but Happy",
        "The Girl on the Train",
        "Rebel Without a Cause",
        "Taller Than I",
        "The Bridge Across Forever",
        "Anne of Green Gables",
        "Escape from the Island at Dawn",
        "Once upon a Time in the West",
        "Death Comes for the Archbishop",
        "Running Down the Hill",
    ])("writes %s", (title) => {
        const text = title.toLowerCase();

        expect(toTitleCase({ text, style: "chicago" })).toBe(title);
    });
});

describe("toTitleCase with a dot inside a word", () => {
    it.each([
        ["getting started with next.js", "Getting Started With Next.js"],
        ["node.js/next.js on example.com", "Node.js/Next.js On Example.com"],
        ["three.js and 3.js", "Three.js And 3.js"],
        [".net core", ".Net Core"],
        ["a Ph.D. thesis", "A Ph.D. Thesis"],
        ["the u.s.a. economy", "The U.S.A. Economy"],
        ["9 a.m. to 5 p.m.", "9 A.M. To 5 P.M."],
        ["the end. a start", "The End. A Start"],
    ])("writes %s", (text, title) => {
        expect(toTitleCase(text)).toBe(title);
    });

    it.each([
        ["fix e.g. and i.e. in the docs", "Fix e.g. and i.e. in the Docs"],
        ["e.g. this", "e.g. This"],
        ["E.g. this, I.E. that", "E.g. This, I.E. That"],
        ["the e.g.o. group", "The E.G.O. Group"],
    ])("leaves e.g. and i.e. as written in %s", (text, title) => {
        expect(toTitleCase({ text, style: "apa" })).toBe(title);
        expect(toTitleCase({ text, style: "apa", keepCapitals: true })).toBe(
            title,
        );
    });
});

describe("toTitleCase with a small word in a hyphenated word", () => {
    it.each(["apa", "chicago"] as const)(
        "capitalizes the first part and no later small word in %s",
        (style) => {
            const titles = [
                "An In-Depth Look at On-Call Work",
                "The Up-to-Date A-to-Z List",
                "A State-of-the-Art Car",
                "Work (In-House) by the Sea",
                "The On‑Site Team",
            ];

            for (const title of titles) {
                const text = title.toLowerCase();

                expect(toTitleCase({ text, style })).toBe(title);
            }
            expect(
                toTitleCase({ text: "work on - and off - the job", style }),
            ).toBe("Work on - and off - the Job");
        },
    );

    it("leaves a name with an inner capital as written", () => {
        const text = "an iPhone-ready in-ear mic";

        expect(toTitleCase({ text, style: "apa", keepCapitals: true })).toBe(
            "An iPhone-Ready In-Ear Mic",
        );
    });
});
