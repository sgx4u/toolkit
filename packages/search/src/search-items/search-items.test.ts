import { describe, expect, it } from "vitest";
import { searchItems } from "./search-items.js";

type ContactType = {
    name: string;
    email?: string;
    tags?: string[];
    id?: number;
    isActive?: boolean;
};

const contacts: ContactType[] = [
    {
        name: "Ann O'Brien",
        email: "ann@shop.example",
        tags: ["vip"],
        id: 10023,
    },
    { name: "José Álvarez", email: "jose@shop.example", id: 10024 },
    { name: "Anna Lee", tags: ["new lead", "wholesale"] },
];

/** The names of the contacts the query finds. */
const search = (query: string): string[] =>
    searchItems({
        items: contacts,
        query,
        fields: ["name", "email", "tags", "id"],
    }).map((result) => result.item.name);

/** The texts the query finds, each searched as it is. */
const names = (items: string[], query: string): string[] =>
    searchItems({ items, query, fields: [(item) => item] }).map(
        (result) => result.item,
    );

describe("searchItems", () => {
    it("needs every word, in any order and any field", () => {
        expect(search("ann vip")).toEqual(["Ann O'Brien"]);
        expect(search("shop ann")).toEqual(["Ann O'Brien"]);
        expect(search("wholesale lead")).toEqual(["Anna Lee"]);
        expect(search("ann zebra")).toEqual([]);
    });

    it("ignores case, Latin accents, apostrophes and punctuation", () => {
        expect(search("JOSE alvarez")).toEqual(["José Álvarez"]);
        expect(search("obrien")).toEqual(["Ann O'Brien"]);
        expect(search("o\u2019brien")).toEqual(["Ann O'Brien"]);
        expect(search("ann@shop.example")).toEqual(["Ann O'Brien"]);
        expect(names(["File: Open"], "open file")).toEqual(["File: Open"]);
    });

    it("matches a start of a word and ranks an equal word first", () => {
        expect(search("ann")).toEqual(["Ann O'Brien", "Anna Lee"]);
        expect(
            names(["pineapple", "apple pie", "apples", "apple"], "apple"),
        ).toEqual(["apple", "apple pie", "apples"]);
    });

    it("allows typos by the length of the word", () => {
        expect(names(["Receipt"], "reciept")).toEqual(["Receipt"]);
        expect(names(["Settings"], "setings")).toEqual(["Settings"]);
        expect(names(["notification"], "notifcatoin")).toEqual([
            "notification",
        ]);
        expect(names(["cart"], "care")).toEqual(["cart"]);
        expect(names(["cat"], "cot")).toEqual([]);
        expect(names(["keyboard"], "keybaord shortcut")).toEqual([]);
        expect(names(["lamp"], "lxmq")).toEqual([]);
        expect(names(["silent"], "listen")).toEqual([]);
        expect(search("10023")).toEqual(["Ann O'Brien"]);
    });

    it("finds a half-typed word with a typo from 5 characters", () => {
        expect(names(["Receipts"], "recie")).toEqual(["Receipts"]);
        expect(names(["international"], "intrenat")).toEqual(["international"]);
        expect(names(["carbon"], "carv")).toEqual([]);
    });

    it("orders exact, start, typo and typo in the start", () => {
        expect(
            names(["prnited", "printed", "printer", "print"], "print"),
        ).toEqual(["print", "printed", "printer", "prnited"]);
    });

    it.each([
        ["abc", "abd", false],
        ["abcd", "abce", true],
        ["abcdefg", "abcdexy", false],
        ["abcdefgh", "abcdefxy", true],
        ["a".repeat(64), `${"a".repeat(63)}b`, true],
        ["a".repeat(65), `${"a".repeat(64)}b`, false],
    ])("allows typos from the length of %s", (query, text, isFound) => {
        expect(
            searchItems({ items: [text], query, fields: [String] }),
        ).toHaveLength(isFound ? 1 : 0);
    });

    it("keeps the order of items whose words count the same", () => {
        const items = [
            "alphax bravoxxx deltaxxxx",
            "alphaxxxx bravoxxx deltax",
            "alphaxxx bravoxxxx deltax",
        ];

        expect(names(items, "alpha bravo delta")).toEqual(items);
    });

    it("gives no typos to a very long word", () => {
        const word = "a".repeat(70);
        expect(names([`${word}b`], word)).toEqual([`${word}b`]);
        expect(names([`b${word}`], word)).toEqual([]);
    });

    it("finds a part of a word in a script without spaces", () => {
        expect(names(["東京都庁", "大阪"], "京都")).toEqual(["東京都庁"]);
    });

    it("returns ranges of the written text", () => {
        const [result] = searchItems({
            items: [{ title: "Crème brûlée, O'Neill's" }],
            query: "brule onei",
            fields: ["title"],
        });
        const [match] = result!.matches;
        expect(
            match!.ranges.map(({ start, end }) =>
                match!.text.slice(start, end),
            ),
        ).toEqual(["brûlé", "O'Nei"]);
        const [decomposed] = searchItems({
            items: [{ title: "Cre\u0300me" }],
            query: "cre",
            fields: ["title"],
        });
        expect(decomposed!.matches[0]!.ranges).toEqual([{ start: 0, end: 4 }]);
    });

    it.each(["'", "\u2018", "\u2019", "\u02BC"])(
        "highlights the whole word around the apostrophe %s",
        (apostrophe) => {
            expect(
                searchItems({
                    items: [`Mary O${apostrophe}Brien`],
                    query: "obrien",
                    fields: [String],
                })[0]?.matches[0]?.ranges,
            ).toEqual([{ start: 5, end: 12 }]);
        },
    );

    it("names the field and the matched value of a list", () => {
        const [result] = searchItems({
            items: contacts,
            query: "whole",
            fields: ["name", "tags"],
        });
        expect(result).toMatchObject({ index: 2, item: contacts[2] });
        expect(result!.matches).toEqual([
            {
                field: "tags",
                text: "wholesale",
                ranges: [{ start: 0, end: 5 }],
            },
        ]);
        const [byFunction] = searchItems({
            items: contacts,
            query: "lee",
            fields: [(contact) => contact.name],
        });
        expect(byFunction!.matches[0]!.field).toBe(0);
    });

    it("weighs fields and leaves out a weight of 0", () => {
        const items = [
            { title: "Other", body: "alpha" },
            { title: "Alpha", body: "other" },
        ];
        const order = (title: number, body: number): number[] =>
            searchItems({
                items,
                query: "alpha",
                fields: [
                    { by: "title", weight: title },
                    { by: "body", weight: body },
                ],
            }).map((result) => result.index);
        expect(order(2, 1)).toEqual([1, 0]);
        expect(order(1, 2)).toEqual([0, 1]);
        expect(order(1, 0)).toEqual([1]);
        expect(order(Number.NaN, Infinity)).toEqual([]);
        expect(order(1, Infinity)).toEqual([1]);
        for (const weight of [0, -1]) {
            const [result] = searchItems({
                items: [{ title: "Alpha", body: "alpha" }],
                query: "alpha",
                fields: ["title", { by: "body", weight }],
            });
            expect(result!.matches.map((match) => match.field)).toEqual([
                "title",
            ]);
        }
    });

    it("finds nothing without a field to search", () => {
        expect(
            searchItems({ items: contacts, query: "ann", fields: [] }),
        ).toEqual([]);
    });

    it("honours limit and minimumScore", () => {
        const items = ["apple", "apples"];
        const fields = [(item: string) => item];
        expect(
            searchItems({ items, query: "apple", fields, limit: 1 }),
        ).toHaveLength(1);
        expect(
            searchItems({ items, query: "apple", fields, limit: -1 }),
        ).toEqual([]);
        expect(
            searchItems({ items, query: "apple", fields, minimumScore: 1 }),
        ).toHaveLength(1);
        expect(searchItems({ items, query: "apple", fields })[0]!.score).toBe(
            1,
        );
    });

    it("returns every item for a query without words", () => {
        expect(search(" - ")).toEqual(contacts.map((contact) => contact.name));
        expect(
            searchItems({
                items: contacts,
                query: "",
                fields: ["name"],
                limit: 1,
            }),
        ).toEqual([{ item: contacts[0], index: 0, score: 0, matches: [] }]);
    });

    it("skips missing values and values that are not text", () => {
        expect(
            searchItems({
                items: [{ name: "x", isActive: true }],
                query: "true",
                fields: ["isActive", "name"],
            }),
        ).toEqual([]);
    });

    it("searches 10,000 items quickly", () => {
        const items = Array.from({ length: 10_000 }, (_, index) => ({
            name: `Customer ${index} Receipt`,
            city: `Town${index % 500} Nörth`,
        }));
        const started = performance.now();
        const results = searchItems({
            items,
            query: "custmer town42 north",
            fields: ["name", "city"],
        });
        expect(performance.now() - started).toBeLessThan(10_000);
        expect(results.length).toBeGreaterThan(0);
    });

    it("uses only the first 64 different words of a query", () => {
        const words = Array.from({ length: 64 }, (_, index) => `w${index}w`);
        const text = words.join(" ");
        expect(names([text], `${text} ${text} zebra`)).toEqual([text]);
        expect(names([text], `zebra ${text}`)).toEqual([]);
    });

    it("counts only words with a letter or a digit", () => {
        const items = ["Crash on save"];
        expect(names(items, "crash \u2764\uFE0F")).toEqual(items);
        expect(names(items, "\u26A0\uFE0F")).toEqual(items);
        expect(names(["\u2764\uFE0Fcrash"], "crash")).toHaveLength(1);
    });

    const highlighted = (item: string, query: string): string[] => {
        const [result] = searchItems({
            items: [item],
            query,
            fields: [String],
        });
        const [match] = result!.matches;

        return match!.ranges.map(({ start, end }) => item.slice(start, end));
    };

    it("highlights each occurrence of each word and joins touching ones", () => {
        expect(highlighted("東京の新しい都庁", "東京 庁")).toEqual([
            "東京",
            "庁",
        ]);
        expect(highlighted("東京と東京都", "東京")).toEqual(["東京", "東京"]);
        expect(highlighted("東京都庁", "東京 都庁")).toEqual(["東京都庁"]);
        expect(highlighted("東京都庁", "東京都 京都庁")).toEqual(["東京都庁"]);
        expect(highlighted("東京都庁", "東京都庁 京都")).toEqual(["東京都庁"]);
        expect(highlighted("あああ", "ああ")).toEqual(["あああ"]);
        expect(highlighted("banban", "ban")).toEqual(["ban"]);
        expect(highlighted("東京都庁", "東京都丁")).toEqual(["東京都庁"]);
        expect(highlighted("an apple, an Apple", "apple")).toEqual([
            "apple",
            "Apple",
        ]);
    });

    it("highlights whole Korean syllables written in parts", () => {
        const item = "한글 문서".normalize("NFD");
        expect(highlighted(item, "한글")).toEqual(["한글".normalize("NFD")]);
    });

    it("highlights a long run of one character in time", () => {
        const item = "あ".repeat(100_000);
        const started = performance.now();
        expect(highlighted(item, "あ".repeat(50_000))).toEqual([item]);
        expect(performance.now() - started).toBeLessThan(10_000);
    });

    it.each([
        ["iphone", "新しいiPhoneを買う", { start: 3, end: 9 }],
        ["excel", "使用Excel表格", { start: 2, end: 7 }],
        ["3", "第3章", { start: 1, end: 2 }],
        ["line", "ติดต่อLINEได้", { start: 6, end: 10 }],
    ])("finds %s inside a script without spaces", (query, text, range) => {
        const [result] = searchItems({
            items: [text],
            query,
            fields: [String],
        });

        expect(result?.matches[0]?.ranges).toEqual([range]);
    });

    it("does not start inside a Latin word there", () => {
        expect(
            searchItems({
                items: ["新しいiPhone"],
                query: "hone",
                fields: [String],
            }),
        ).toEqual([]);
    });

    it("joins the ranges on both sides of a change of script", () => {
        const [result] = searchItems({
            items: ["Tシャツ"],
            query: "tシャツ",
            fields: [String],
        });

        expect(result?.matches[0]?.ranges).toEqual([{ start: 0, end: 4 }]);
    });

    it("reads a lone modifier apostrophe as no word", () => {
        expect(
            searchItems({ items: ["a"], query: "ʼ", fields: [String] }),
        ).toEqual([{ item: "a", index: 0, score: 0, matches: [] }]);
    });

    it("reads full-width letters and digits as ordinary ones", () => {
        const [result] = searchItems({
            items: ["型番 ＡＢＣ１２"],
            query: "abc12",
            fields: [String],
        });

        expect(result?.matches[0]?.ranges).toEqual([{ start: 3, end: 8 }]);
    });
});

describe("searchItems outside the Basic Multilingual Plane", () => {
    // Deseret letters, each two UTF-16 code units long.
    const [a, b, c, d, e] = Array.from({ length: 5 }, (_, index) =>
        String.fromCodePoint(0x10428 + index),
    ) as [string, string, string, string, string];

    it.each([
        ["a missing letter", a + b + d + e],
        ["a missing letter in a half-typed word", a + b + d + e + a],
    ])("counts %s as one typo", (_, query) => {
        const item = a + b + c + d + e + a + b + c;
        const word = query.length > 8 ? item : a + b + c + d + e;
        const [result] = searchItems({
            items: [word],
            query,
            fields: [String],
        });

        expect(result?.item).toBe(word);
        const end = result?.matches[0]?.ranges[0]?.end as number;
        expect(end % 2).toBe(0);
    });
});
