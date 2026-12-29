import { describe, expect, it } from "vitest";
import {
    findFittingEnd,
    findFittingStart,
    keepTogetherRank,
    listAtoms,
    packAtoms,
    paragraphRank,
    sentenceRank,
    listCharacters,
} from "./atoms.util.js";
import type { AtomType, FitsType } from "./atoms.util.js";

function countWords(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
}

function wordsFit(text: string, limit: number): FitsType {
    return ({ start, end }) => countWords(text.slice(start, end)) <= limit;
}

function listWordAtoms(
    text: string,
    limit: number,
    rank = paragraphRank,
): AtomType[] {
    return listAtoms({
        text,
        range: { start: 0, end: text.length },
        rank,
        fits: wordsFit(text, limit),
        locale: "en",
        functionName: "demo",
        maxTokens: limit,
    });
}

/** Makes touching atoms from `[length, rank]` pairs. */
function makeAtoms(entries: [length: number, rank: number][]): AtomType[] {
    let start = 0;

    return entries.map(([length, rank]) => {
        const atom = { start, end: start + length, rank };
        start += length;

        return atom;
    });
}

function lengthFits(limit: number): FitsType {
    return ({ start, end }) => end - start <= limit;
}

describe("rank constants", () => {
    it("orders the ranks", () => {
        expect(keepTogetherRank).toBe(-1);
        expect(sentenceRank).toBe(2);
        expect(paragraphRank).toBe(4);
    });
});

describe("listAtoms", () => {
    it("returns the span as one atom when it fits", () => {
        expect(listWordAtoms("a b c", 5, 3)).toEqual([
            { start: 0, end: 5, rank: 3 },
        ]);
    });

    it("splits at blank lines, giving the later piece rank 4", () => {
        expect(listWordAtoms("a b\n\nc d", 2, 3)).toEqual([
            { start: 0, end: 5, rank: 3 },
            { start: 5, end: 8, rank: 4 },
        ]);
    });

    it("splits at line breaks, giving the later piece rank 3", () => {
        expect(listWordAtoms("a b\nc d", 2)).toEqual([
            { start: 0, end: 4, rank: 4 },
            { start: 4, end: 7, rank: 3 },
        ]);
    });

    it("splits into sentences, giving a later sentence rank 2", () => {
        expect(listWordAtoms("A b. C d.", 2)).toEqual([
            { start: 0, end: 5, rank: 4 },
            { start: 5, end: 9, rank: 2 },
        ]);
    });

    it("splits into words, giving a later word rank 1", () => {
        expect(listWordAtoms("aa bb cc", 1)).toEqual([
            { start: 0, end: 3, rank: 4 },
            { start: 3, end: 6, rank: 1 },
            { start: 6, end: 8, rank: 1 },
        ]);
    });

    it("splits into characters, giving a later character rank 0", () => {
        const text = "abcd";
        const atoms = listAtoms({
            text,
            range: { start: 0, end: 4 },
            rank: 3,
            fits: ({ start, end }) => end - start <= 1,
            locale: "en",
            functionName: "demo",
            maxTokens: 1,
        });

        expect(atoms).toEqual([
            { start: 0, end: 1, rank: 3 },
            { start: 1, end: 2, rank: 0 },
            { start: 2, end: 3, rank: 0 },
            { start: 3, end: 4, rank: 0 },
        ]);
    });

    it("uses a finer level only for the piece that does not fit", () => {
        const text = "a b\n\nc d e. F g";
        const atoms = listWordAtoms(text, 3);

        expect(atoms.map(({ start, end }) => text.slice(start, end))).toEqual([
            "a b\n\n",
            "c d e. ",
            "F g",
        ]);
        expect(atoms.map(({ rank }) => rank)).toEqual([4, 4, 2]);
    });

    it("covers the span without gaps", () => {
        const text = "One two three.  Four five six.\n\nSeven eight nine ten.";
        const atoms = listWordAtoms(text, 2);

        expect(atoms[0]!.start).toBe(0);
        expect(atoms.at(-1)!.end).toBe(text.length);
        atoms.slice(1).forEach((atom, index) => {
            expect(atom.start).toBe(atoms[index]!.end);
        });
    });

    it("joins whitespace to the piece before it", () => {
        const text = "aa  bb";

        expect(
            listWordAtoms(text, 1).map(({ start, end }) =>
                text.slice(start, end),
            ),
        ).toEqual(["aa  ", "bb"]);
    });

    it("joins leading whitespace to the piece after it", () => {
        const text = " a b";
        const atoms = listAtoms({
            text,
            range: { start: 0, end: 4 },
            rank: 4,
            fits: wordsFit(text, 1),
            locale: "en",
            functionName: "demo",
            maxTokens: 1,
        });

        expect(atoms).toEqual([
            { start: 0, end: 3, rank: 4 },
            { start: 3, end: 4, rank: 1 },
        ]);
    });

    it("joins several leading blank pieces to the piece after them", () => {
        const text = "\n\na\nb";

        expect(listWordAtoms(text, 1)).toEqual([
            { start: 0, end: 4, rank: 4 },
            { start: 4, end: 5, rank: 3 },
        ]);
    });

    it("keeps a trailing line break with its line", () => {
        expect(listWordAtoms("a\nb\n", 1)).toEqual([
            { start: 0, end: 2, rank: 4 },
            { start: 2, end: 4, rank: 3 },
        ]);
    });

    it("throws a RangeError when one character does not fit", () => {
        expect(() =>
            listAtoms({
                text: "ab",
                range: { start: 0, end: 2 },
                rank: 4,
                fits: () => false,
                locale: "en",
                functionName: "demo",
                maxTokens: 1,
            }),
        ).toThrow(
            new RangeError(
                "demo: maxTokens must be at least the token count of one character, received 1",
            ),
        );
    });

    it("uses the locale to find sentences", () => {
        const text = "a b。c d";
        const atoms = listAtoms({
            text,
            range: { start: 0, end: text.length },
            rank: 4,
            fits: wordsFit(text, 2),
            locale: "ja",
            functionName: "demo",
            maxTokens: 2,
        });

        expect(atoms).toEqual([
            { start: 0, end: 4, rank: 4 },
            { start: 4, end: 7, rank: 2 },
        ]);
    });
});

describe("packAtoms", () => {
    it("gives up what a chunk repeats when it would end before an atom that stays with the one before", () => {
        // Each atom is one unit long; a chunk holds three.
        const atoms = [
            { start: 0, end: 1, rank: 4 },
            { start: 1, end: 2, rank: 4 },
            { start: 2, end: 3, rank: 4 },
            { start: 3, end: 4, rank: -1 },
            { start: 4, end: 5, rank: 4 },
        ];
        const within =
            (limit: number) =>
            ({ start, end }: { start: number; end: number }): boolean =>
                end - start <= limit;

        expect(
            packAtoms({ atoms, fits: within(3), overlapFits: within(2) }),
        ).toEqual([
            { start: 0, end: 2 },
            // Repeating both atoms would end the chunk before the one that
            // stays with its neighbour, so only one is repeated.
            { start: 1, end: 4 },
            { start: 2, end: 5 },
        ]);
    });

    it("gives no chunks for no atoms", () => {
        expect(packAtoms({ atoms: [], fits: lengthFits(3) })).toEqual([]);
        expect(
            packAtoms({
                atoms: [],
                fits: lengthFits(3),
                overlapFits: lengthFits(1),
            }),
        ).toEqual([]);
    });

    it("puts everything in one chunk when it fits", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 2],
            [1, 2],
        ]);

        expect(packAtoms({ atoms, fits: lengthFits(3) })).toEqual([
            { start: 0, end: 3 },
        ]);
    });

    it("packs as much as fits", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 2],
            [1, 2],
            [1, 2],
            [1, 2],
            [1, 2],
        ]);

        expect(packAtoms({ atoms, fits: lengthFits(3) })).toEqual([
            { start: 0, end: 3 },
            { start: 3, end: 6 },
        ]);
    });

    it("cuts at the best rank in the second half", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 1],
            [1, 1],
            [1, 3],
            [1, 1],
            [1, 2],
            [1, 1],
            [1, 1],
        ]);

        expect(packAtoms({ atoms, fits: lengthFits(6) })).toEqual([
            { start: 0, end: 3 },
            { start: 3, end: 8 },
        ]);
    });

    it("cuts at the last of several equal boundaries", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 1],
            [1, 2],
            [1, 1],
            [1, 2],
            [1, 1],
            [1, 1],
            [1, 1],
        ]);

        expect(packAtoms({ atoms, fits: lengthFits(6) })).toEqual([
            { start: 0, end: 4 },
            { start: 4, end: 8 },
        ]);
    });

    it("ignores a better boundary in the first half", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 3],
            [1, 1],
            [1, 1],
            [1, 1],
            [1, 1],
        ]);

        expect(packAtoms({ atoms, fits: lengthFits(4) })).toEqual([
            { start: 0, end: 4 },
            { start: 4, end: 6 },
        ]);
    });

    it("cuts at a keep-together boundary only when there is no other", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 3],
            [1, -1],
            [1, -1],
            [1, -1],
            [1, 1],
        ]);

        expect(packAtoms({ atoms, fits: lengthFits(4) })).toEqual([
            { start: 0, end: 1 },
            { start: 1, end: 5 },
            { start: 5, end: 6 },
        ]);
    });

    it("prefers any other boundary over a keep-together one", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, -1],
            [1, -1],
            [1, 2],
            [1, -1],
            [1, 1],
        ]);

        expect(packAtoms({ atoms, fits: lengthFits(4) })).toEqual([
            { start: 0, end: 3 },
            { start: 3, end: 6 },
        ]);
    });

    it("starts a chunk with the end of the one before it", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 1],
            [1, 2],
            [1, 1],
            [1, 2],
            [1, 1],
            [1, 1],
            [1, 1],
        ]);

        expect(
            packAtoms({
                atoms,
                fits: lengthFits(4),
                overlapFits: lengthFits(3),
            }),
        ).toEqual([
            { start: 0, end: 4 },
            { start: 2, end: 6 },
            { start: 4, end: 8 },
        ]);
    });

    it("starts the overlap only at an atom of rank 2 or more", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 1],
            [1, 1],
            [1, 1],
            [1, 1],
            [1, 1],
        ]);

        expect(
            packAtoms({
                atoms,
                fits: lengthFits(3),
                overlapFits: lengthFits(2),
            }),
        ).toEqual([
            { start: 0, end: 3 },
            { start: 3, end: 6 },
        ]);
    });

    it("shortens the overlap when the chunk would not fit", () => {
        const atoms = makeAtoms([
            [2, 4],
            [2, 2],
            [3, 2],
        ]);

        expect(
            packAtoms({
                atoms,
                fits: lengthFits(6),
                overlapFits: lengthFits(4),
            }),
        ).toEqual([
            { start: 0, end: 4 },
            { start: 2, end: 7 },
        ]);
    });

    it("overlaps as far back as the overlap allows", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 2],
            [1, 2],
        ]);

        expect(
            packAtoms({
                atoms,
                fits: lengthFits(2),
                overlapFits: lengthFits(5),
            }),
        ).toEqual([
            { start: 0, end: 2 },
            { start: 1, end: 3 },
        ]);
    });

    it("asks fits few times for a chunk of many atoms", () => {
        const atoms = makeAtoms(
            Array.from({ length: 10_000 }, () => [1, 2] as [number, number]),
        );
        let calls = 0;
        const counted =
            (limit: number): FitsType =>
            (range) => {
                calls += 1;

                return lengthFits(limit)(range);
            };

        const ranges = packAtoms({
            atoms,
            fits: counted(1000),
            overlapFits: counted(100),
        });

        expect(ranges).toHaveLength(11);
        expect(ranges[1]).toEqual({ start: 900, end: 1900 });
        expect(calls).toBeLessThan(500);
    });

    it("ends at the last atom that fits when the better boundary counts more", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 0],
            [1, 0],
            [1, 2],
            [1, 0],
        ]);
        // Three units count more than the limit, and four fit again.
        const fits: FitsType = ({ start, end }) =>
            end - start <= 4 && end - start !== 3;

        expect(packAtoms({ atoms, fits })).toEqual([
            { start: 0, end: 4 },
            { start: 4, end: 5 },
        ]);
    });

    it("repeats nothing without overlapFits", () => {
        const atoms = makeAtoms([
            [1, 4],
            [1, 2],
            [1, 2],
            [1, 2],
        ]);

        expect(packAtoms({ atoms, fits: lengthFits(2) })).toEqual([
            { start: 0, end: 2 },
            { start: 2, end: 4 },
        ]);
    });
});

describe("findFittingStart", () => {
    const text = "One two. Three four.\n\nFive six.";
    const find = (limit: number): number =>
        findFittingStart({
            text,
            locale: "en",
            fits: (end) => end <= limit,
        });

    it("returns the length of a text that passes whole", () => {
        expect(find(text.length)).toBe(text.length);
    });

    it("returns 0 when not even the first character passes", () => {
        expect(find(0)).toBe(0);
    });

    it("ends after the last paragraph, line, sentence or word that passes", () => {
        expect(text.slice(0, find(25))).toBe("One two. Three four.\n\n");
        expect(text.slice(0, find(12))).toBe("One two. ");
        expect(text.slice(0, find(5))).toBe("One ");
    });

    it("cuts inside the first word only", () => {
        expect(text.slice(0, find(2))).toBe("On");
        expect(text.slice(0, find(6))).toBe("One ");
    });
});

describe("findFittingEnd", () => {
    const text = "One two. Three four.\n\nFive six.";
    const find = (limit: number): number =>
        findFittingEnd({
            text,
            locale: "en",
            fits: (start) => text.length - start <= limit,
        });

    it("returns 0 for a text that passes whole", () => {
        expect(find(text.length)).toBe(0);
    });

    it("returns the length when not even the last character passes", () => {
        expect(find(0)).toBe(text.length);
    });

    it("starts at the first paragraph, line, sentence or word that passes", () => {
        expect(text.slice(find(10))).toBe("Five six.");
        expect(text.slice(find(16))).toBe("four.\n\nFive six.");
        expect(text.slice(find(5))).toBe("six.");
    });

    it("cuts inside the last word only", () => {
        const plain = "One two three";
        const findPlain = (limit: number): number =>
            findFittingEnd({
                text: plain,
                locale: "en",
                fits: (start) => plain.length - start <= limit,
            });

        expect(plain.slice(findPlain(2))).toBe("ee");
        expect(plain.slice(findPlain(5))).toBe("three");
    });
});

describe("listCharacters", () => {
    it("lists every character, spaces and pairs of code units too", () => {
        expect(listCharacters("a 👍", "en")).toEqual([
            { start: 0, end: 1, rank: 0 },
            { start: 1, end: 2, rank: 0 },
            { start: 2, end: 4, rank: 0 },
        ]);
    });
});

describe("punctuation at word cuts", () => {
    const listWords = (text: string): string[] =>
        listAtoms({
            text,
            range: { start: 0, end: text.length },
            rank: paragraphRank,
            // One word, with any marks and spaces around it.
            fits: ({ start, end }) =>
                !/\p{L}[^\p{L}]*\s[^\p{L}]*\p{L}/u.test(text.slice(start, end)),
            locale: "en",
            functionName: "demo",
            maxTokens: 1,
        }).map(({ start, end }) => text.slice(start, end));

    it("keeps a closing mark with the word before it", () => {
        expect(listWords("We left, then (later) we came back.")).toEqual([
            "We ",
            "left, ",
            "then ",
            "(later) ",
            "we ",
            "came ",
            "back.",
        ]);
        expect(listWords("Bonjour ! Salut")).toEqual(["Bonjour ! ", "Salut"]);
        expect(listWords("Paris - London")).toEqual(["Paris - ", "London"]);
    });

    it("keeps an opening mark with the word after it", () => {
        expect(listWords('She said "stop" to ((him)) « oui » ok')).toEqual([
            "She ",
            "said ",
            '"stop" ',
            "to ",
            "((him)) ",
            "« oui » ",
            "ok",
        ]);
        expect(listWords("- item in .env now")).toEqual([
            "- item ",
            "in ",
            ".env ",
            "now",
        ]);
    });

    it("keeps every character when a text ends with an opening mark", () => {
        expect(listWords("so then (")).toEqual(["so ", "then ", "("]);
    });
});
