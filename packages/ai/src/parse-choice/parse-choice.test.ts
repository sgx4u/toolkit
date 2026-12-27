import { describe, expect, it } from "vitest";
import { parseChoice } from "./parse-choice.js";

const choices = ["Paris", "London", "New York"];
const pick = (text: string) => parseChoice({ text, choices })?.index;

describe("parseChoice", () => {
    it.each([
        ["B", 1],
        ["b.", 1],
        ["(C)", 2],
        ["**B**", 1],
        ["london", 1],
        ["New York.", 2],
        ["A. Paris", 0],
        ["B) London, because it is older.", 1],
        ["The answer is B.", 1],
        ["Answer: (C)", 2],
        ["**Answer:** A", 0],
        ["I would choose option B here.", 1],
        ["The answer is New York, I think.", 2],
        ["The answer is A. Yes, the answer is Paris.", 0],
    ])("reads %j", (text, index) => {
        expect(pick(text)).toBe(index);
    });

    it.each([
        "",
        "D",
        "Both Paris and London.",
        "A good question.",
        "The answer is not clear.",
        "The answer is A or rather the answer is B.",
        "It is not Paris.",
    ])("gives undefined for %j", (text) => {
        expect(pick(text)).toBeUndefined();
    });

    it("gives the whole result and nothing for too many choices", () => {
        expect(parseChoice({ text: "A", choices })).toEqual({
            index: 0,
            label: "A",
            choice: "Paris",
        });
        expect(
            parseChoice({
                text: "A",
                choices: Array.from({ length: 27 }, () => "x"),
            }),
        ).toBeUndefined();
    });
});

describe("parseChoice with real reply shapes", () => {
    const cities = ["London", "Paris", "Rome", "Oslo", "Bern"];
    const read = (text: string) =>
        parseChoice({ text, choices: cities })?.label;

    it.each([
        ["B", "B"],
        ["b", "B"],
        ["B.", "B"],
        ["(B)", "B"],
        ["[B]", "B"],
        ["**C**", "C"],
        ["Paris", "B"],
        ["paris.", "B"],
        ['"Paris"', "B"],
        ["B) Paris", "B"],
        ["B. Paris", "B"],
        ["B: Paris", "B"],
        ["(B) Paris", "B"],
        ["**B)** Paris", "B"],
        ["**B. Paris**", "B"],
        ["B) Paris, because it is the capital of France.", "B"],
        ["A) London", "A"],
        ["A. London is the capital of England.", "A"],
        ["Option D because it is the oldest.", "D"],
        ["option D", "D"],
        ["**Option B**", "B"],
        ["The correct answer is (B).", "B"],
        ["The correct answer is **B**.", "B"],
        ["The answer is B) Paris.", "B"],
        ["The answer is Paris.", "B"],
        ["The answer is: B", "B"],
        ["Answer: B", "B"],
        ["**Answer:** (B) Paris", "B"],
        ["**Answer: B**", "B"],
        ["Final answer: B", "B"],
        ["The correct option is B.", "B"],
        ["The best answer would be B.", "B"],
        ["I would choose B.", "B"],
        ["I'd pick option C.", "C"],
        ["I choose A because it fits.", "A"],
        ["The answer is A since it is older.", "A"],
        ["The answer is A, I think.", "A"],
        ["I am not sure, but the answer is B.", "B"],
        ["No, the answer is B.", "B"],
        ["Let me think. The city is in France.\n\nAnswer: B", "B"],
        ["The answer is B. A city on the Seine, it fits.", "B"],
        [
            "The answer is B. It is in the U.S.A. of Europe, e.g. near the sea.",
            "B",
        ],
        ["The answer is A. Yes, the answer is London.", "A"],
        ["B) Paris. London is too far north.", "B"],
        ["The answer is B. A is wrong because it is older.", "B"],
        ["**B**\n\nA and C are not capitals.", "B"],
        ["B\n\nRome is too far south.", "B"],
        ["The answer is B. London is too far north.", "B"],
        ["The answer is B, not A.", "B"],
        ["The answer is B. Option A is wrong.", "B"],
        ["The answer is B. I would not choose A.", "B"],
        ["Do not pick A. The answer is B.", "B"],
        ["**Answer:** (B) Paris\n\nLondon is not on the Seine.", "B"],
        ["B) Paris, not London", "B"],
        ["B: Paris. London and Rome are wrong.", "B"],
        ["B) Paris\n\nA) is wrong, and so is C).", "B"],
        ["Option B: Paris. Option A is a trap.", "B"],
        ["I choose B. London is too far north.", "B"],
        ["Final answer: B (Paris). A was tempting.", "B"],
        ["The correct option is B; A and C are not.", "B"],
        ["The answer is Paris, and London is wrong.", "B"],
    ])("reads %j as %s", (text, label) => {
        expect(read(text)).toBe(label);
    });

    it.each([
        "A) London. It is actually the capital of England.",
        "Some pick London.\nAnswer: B",
        "London is older.\n\nThe final answer is **B** (Paris).",
        "B) Paris. C is too small and D is a trap.",
        "B) Paris. C and D are too small.",
        "I'd go with B.",
    ])("reads the plain statement in %j", (text) => {
        expect(read(text)).toBe(text.startsWith("A)") ? "A" : "B");
    });

    it.each([
        "The answer is A or B.",
        "The answer is A and C.",
        "Answer: A/B",
        "Answer: B or A",
        "The answer is B, C or D.",
        "A) or B)",
        "A. London or B. Paris",
        "The answer is Paris or London.",
        "I would not choose A.",
        "I wouldn't choose A.",
        "Never select B.",
        "Do not pick A, it is wrong.",
        "A) is wrong.",
        "Option A is incorrect.",
        "Option A is a trap; B is right.",
        "B) Paris. The answer is C.",
        "The answer is A matter of opinion.",
        "E.g. it depends.",
        "Either A or B could work.",
        "Both A and B.",
        "I cannot choose.",
        "I'm not sure the answer is B.",
        "The answer is B. Actually, London is right.",
        "B) Paris. No, wait, it is Rome.",
        "B) Paris. Answer: C",
        "The answer is B. The answer is C.",
        "The answer is not B. A is.",
        "The answer is A or B. C is wrong.",
        "B) Paris or C) Rome",
        "A) London\nB) Paris\nC) Rome",
        "A) London is wrong. B) Paris is right.",
        "The wrong answer is London; Paris is right.",
        "Some pick London, but it is Paris.",
        "If the answer is London, then Paris is wrong.",
        "A: Incorrect. B: Correct.",
        "A) Incorrect. B) Correct.",
        "Option A: wrong. Option B: right.",
        "A: No. B: Yes.",
        "A) ✗ B) ✓",
        "A) Paris - wrong. B) London - right.",
        "A: Incorrect.\nC: Incorrect.",
        "A: incorrect\nThe right one: B",
        "A. Wrong\n\nC. Right",
        "A) London (incorrect)",
        "A) London ❌",
        "A: False.",
        "A. London — no",
        "A: Not correct.",
        "A: Partially. B: Correct.",
        "A) London B) Paris C) Rome",
        "A. London; B. Paris",
        "Answer: A. Hmm, actually B.",
        "Answer: A. Oh wait, B.",
        "Answer: A, actually B.",
        "Answer: A - wait, B.",
        "The answer is A? No, it is B.",
        "Answer: A. Sorry, I meant B.",
        "Answer: A. Hmm, B.",
        "Answer: A... no, B.",
        "Answer: A, no, B.",
        "Answer: A. But B is better.",
        "Answer: A. Let me reconsider. B.",
        "Answer: A. On reflection, it's B.",
        "Answer: A. I take that back: B.",
        "Answer: A. Or rather, B.",
        "Answer: A (edit: B)",
        "Answer: A. Correction: B",
        "Answer: A. No — Paris.",
        "Answer: A — B.",
        "B) Paris. Hmm, Rome.",
        "Answer: A. Instead, B.",
        "Many think the answer is A, but it is B.",
        "A common mistake is to say the answer is A. It is B.",
        "The answer is A. However, B is also correct.",
        "The answer is A, but it could also be B.",
        "I think the answer is A, although B is possible.",
        "Is the answer A? I think B.",
        "I would pick A, but the correct one is B.",
        "The answer is A. No, B.",
        "The answer is A. That is wrong; B is right.",
        "My answer: A. My mistake, it should be Paris.",
        "The answer is A (or B).",
        "The answer is A. Alternatively, B.",
        "The answer is A. On second thoughts B.",
        "The answer is A. In fact, B.",
        "The answer is A. Then again, B.",
        "The answer is A. Probably B though.",
        "The answer is A. However, Paris.",
        "The answer is A. That's incorrect.",
        "The answer is A... actually it's B.",
        "Answer: A. Revised answer: B",
        "The answer is A. The answer should be B.",
        "The answer is A. Looking again, the answer should be B.",
        "Answer: A\nSorry, the answer should be B.",
        "Answer: A. No, the answer should be B.",
        "Answer: A. That's a mistake; the answer must be B.",
        "Answer: A. The answer should be Paris.",
        "The answer is A. On second look, the correct answer should be B.",
        "Answer: A. The right answer should be B.",
        "Answer: A. The answer's B.",
        "The answer is A. The answer is now B.",
        "Answer: A. The answer is really B.",
        "Answer: A. The answer is in fact B.",
        "Answer: A. I change my answer to B.",
        "Answer: A. My final choice is B.",
        "The answer is B as well as C.",
        "The answer is B plus C.",
        "The answer is B, and so is C.",
        "Answer: A. B wins.",
        "Answer: A. Why not B",
        "Answer: A. Is it not B?",
        "Answer: A. B is not wrong.",
        "Answer: A. Not A, B.",
        "Answer: A. Sorry, b.",
        "Answer: A\nAnswer: B",
        "The answer is B if it rains.",
        "Option B might work.",
        "Many think the answer is A.",
        "Answer: B, but C would also work",
        "Option B is correct. London is older.",
        "Answer: B\n\nA is older and C is smaller.",
        "A) London. Wrong answers include Paris.",
        "The answer is A. Wait times in Paris are irrelevant.",
        "The answer is A. Paris is actually smaller.",
        "**A) London**\n\nWhy the others are wrong:\n- B) Paris is in France.",
        "**B** is the correct one. London is older.",
        "(B). Rome and Oslo are smaller.",
        "**B. Paris** because Rome is in Italy.",
        "Answer: A. B is too good to reject.",
    ])("gives undefined for %j", (text) => {
        expect(read(text)).toBeUndefined();
    });

    it.each([
        "The answer is A.",
        "The answer is A. B, C and D are wrong.",
        "The answer is A. Not B, C, or D.",
        "The answer is A. B is incorrect. C is incorrect.",
        "A: Correct. B: Incorrect.",
        "A) London - correct. B) Paris - wrong.",
        "**Answer: A**\n\nExplanation:\nA) London - right\nB) Paris - wrong",
        "The answer is A. It is a big city.",
        "The answer is A. It is not B.",
        "A) London. Not Paris.",
        "The answer is A. No other option fits.",
        "The answer is A. No, Paris is not the capital.",
        "The answer is A. I don't think B is right.",
    ])("keeps the pick of %j", (text) => {
        expect(read(text)).toBe("A");
    });

    it.each([
        ["The answer is 4.5", ["4", "5"]],
        ["The answer is 1,000", ["1", "2"]],
        ["The answer is 3/4", ["3", "4"]],
        ["I choose 2.5 hours", ["2", "3"]],
        ["The answer is 4", ["3", "4"]],
        ["B) 4. The answer is 5.", ["5", "4"]],
    ])("does not pick a number by its text in %j", (text, options) => {
        expect(parseChoice({ text, choices: options })).toBeUndefined();
    });

    it("reads replies with numbers and words as choices", () => {
        const label = (text: string, choices: string[]) =>
            parseChoice({ text, choices })?.label;

        expect(
            label("The answer is C) 4, as 2 + 2 = 4.", ["2", "3", "4"]),
        ).toBe("C");
        expect(label("B) Vitamin C", ["Vitamin A", "Vitamin C", "Zinc"])).toBe(
            "B",
        );
        expect(label("A) Yes, there is no doubt.", ["Yes", "No"])).toBe("A");
        expect(label("The answer is York.", ["New York", "York"])).toBe("B");
        expect(label("The answer is New York.", ["New York", "York"])).toBe(
            "A",
        );
        expect(label("The answer is A dog.", ["A cat", "A dog"])).toBe("B");
    });

    it.each([
        ["E. coli is the most likely cause.", 0],
        ["The answer is E. coli.", 0],
        ["I choose E. coli", 0],
        ["Answer: B. F. Skinner", 3],
        ["B. F. Skinner developed it.", 3],
        ["E) Shigella", 4],
        ["B. Salmonella", 1],
        ["The answer is E.", 4],
        ["E. coli is wrong.", undefined],
    ])("tells an initial from a letter in %j", (text, index) => {
        const choices = [
            "E. coli",
            "Salmonella",
            "Listeria",
            "B. F. Skinner",
            "Shigella",
        ];
        expect(parseChoice({ text, choices })?.index).toBe(index);
    });
});

describe("parseChoice with choices that differ by case or marks", () => {
    it.each([
        ["String", ["string", "String"], 1],
        ["string", ["string", "String"], 0],
        ["String.", ["string", "String"], 1],
        ["Answer: String", ["string", "String"], 1],
        ["The answer is String.", ["string", "String"], 1],
        ["True", ["true", "True"], 1],
        ["__init__", ["init", "__init__"], 1],
        ["init", ["init", "__init__"], 0],
        ["The answer is __init__.", ["init", "__init__"], 1],
        ["The answer is **__init__**", ["init", "__init__"], 1],
        ["The answer is **init**.", ["init", "__init__"], 0],
        ["()", ["[]", "{}", "()", "None"], 2],
        [".5", ["5", ".5"], 1],
        ["'a'", ["a", "'a'"], 1],
        ["x", ["(x)", "x"], 1],
        ["(x)", ["(x)", "x"], 0],
        ["The answer is (x).", ["(x)", "x"], 0],
    ])("reads %j of %j", (text, choices, index) => {
        expect(parseChoice({ text, choices })?.index).toBe(index);
    });

    it.each([
        ["STRING", ["string", "String"]],
        ["The answer is STRING.", ["string", "String"]],
        ["**__init__**", ["init", "__init__"]],
        ["", ["[]", "{}"]],
        ["**", ["[]", "{}"]],
    ])("gives undefined for %j of %j", (text, choices) => {
        expect(parseChoice({ text, choices })).toBeUndefined();
    });
});

describe("parseChoice with a choice that is a letter", () => {
    const choices = ["Java", "C", "Python"];

    it.each(["C", "c", "C.", "(C)", "**C**"])(
        "gives undefined for %j, the text of one and the letter of another",
        (text) => {
            expect(parseChoice({ text, choices })).toBeUndefined();
        },
    );

    it("reads a letter that is no text, and a text that is its own letter", () => {
        expect(parseChoice({ text: "B", choices })?.choice).toBe("C");
        expect(parseChoice({ text: "B", choices: ["A", "B"] })?.index).toBe(1);
        expect(parseChoice({ text: "R", choices: ["C", "R"] })?.index).toBe(1);
    });
});

describe("parseChoice with a choice called not wholly wrong", () => {
    it.each(["entirely", "necessarily", "completely"])(
        "does not take not %s wrong as ruled out",
        (adverb) => {
            const text = `The answer is B. C is not ${adverb} wrong.`;

            expect(
                parseChoice({ text, choices: ["x", "y", "z"] }),
            ).toBeUndefined();
        },
    );
});

describe("parseChoice on a reply that takes its answer back behind it", () => {
    it.each([
        "The answer is B, which is incorrect.",
        "Option B, but that's wrong.",
        "Option B. is wrong",
    ])("gives undefined for %j", (text) => {
        expect(
            parseChoice({ text, choices: ["Paris", "London"] }),
        ).toBeUndefined();
    });
});

describe("parseChoice with a choice that is a letter and a sign", () => {
    const languages = ["Java", "C++", "Python"];

    it.each([
        ["The answer is C++.", languages, 1],
        ["I choose C++ because it is fast.", languages, 1],
        ["Answer: **C++**", languages, 1],
        ["The answer is C#.", ["Java", "C#", "Go"], 1],
        ["Answer: C#", ["Java", "C#", "Go"], 1],
        ["The answer is F#.", ["Java", "C#", "F#"], 2],
        ["The answer is A*.", ["Dijkstra", "A*", "BFS"], 1],
        ["The answer is R.", ["Python", "R", "Julia"], 1],
        ["I would choose R here.", ["Python", "R", "Julia"], 1],
        ["I would choose R.", ["Python", "R", "Julia"], 1],
        ["The answer is B+.", ["O+", "B+", "A+"], 1],
        ["The answer is A+.", ["O+", "B+", "A+"], 2],
        ["The answer is Z.", ["Python", "R", "Julia"], undefined],
        ["The answer is C.", ["Java", "C", "Python"], undefined],
    ])("reads %j of %j", (text, choices, index) => {
        expect(parseChoice({ text, choices })?.index).toBe(index);
    });
});

describe("parseChoice on a letter that is named and then rejected", () => {
    const cities = ["Paris", "London", "Rome"];
    const read = (text: string) =>
        parseChoice({ text, choices: cities })?.label;

    it.each([
        "Option B, while tempting, is incorrect.",
        "Option B, however, is wrong.",
        "Option B, although popular, is not correct.",
        "B) London, while tempting, is incorrect.",
        "B) London, however, is wrong.",
        "B) London (which is incorrect)",
        "Option B, however, is wrong. The right one is the first.",
        "Option B, though, is incorrect.",
        "Option B, in my view, is incorrect.",
        "Option B, on reflection, is wrong.",
        "Option B (the usual guess) is wrong.",
        "Option B — while tempting — is incorrect.",
        "B) London, though tempting, is not the answer.",
        "The answer is B, however, that is wrong.",
        "Option B is, however, wrong.",
        "Option B is actually incorrect.",
        "Option B is clearly wrong.",
        "Option B would be incorrect.",
        "Option B is tempting but wrong.",
        "Option B is incorrect because it is older.",
        "Option B can't be right.",
        "B, which many pick, is wrong.",
        "B) London. This is incorrect.",
        "B) London. However, this is wrong.",
        "B) London - this is wrong.",
        "B) London; that is incorrect.",
        "B) London. Incorrect.",
        "B) London. That answer is wrong.",
        "B. This is false.",
        "B. London? No.",
        "The answer is B? No.",
        "The answer is B. That is incorrect.",
        "The answer is B. This is not true.",
        "Answer: B. Which is false.",
        "The answer is B, but it is wrong.",
        "B is wrong.",
        "The answer is not B.",
        "It is not B.",
        "Not B.",
        "C, not B.",
        "I would pick C rather than B.",
        "The answer is C rather than B.",
        "Rather than B, the answer is C.",
        "The answer is A rather than B.",
    ])("gives undefined for %j", (text) => {
        expect(read(text)).toBeUndefined();
    });

    it.each([
        ["The answer is C, not B.", "C"],
        ["B is incorrect. The answer is C.", "C"],
        ["The answer is B. It is wrong to think it is older.", "B"],
        ["B) London. This is not a trick.", "B"],
        ["Option B, in London, is the one.", "B"],
        ["B) London (the capital of England).", "B"],
        ["The answer is B, which is correct.", "B"],
    ])("reads %j as %s", (text, label) => {
        expect(read(text)).toBe(label);
    });
});

describe("parseChoice when the next sentence starts with the chosen text", () => {
    const choices = ["London", "Paris", "Rome"];

    it.each([
        "The answer is B. Paris is the capital.",
        "The answer is B.\n\nParis is the capital.",
        "**Answer: B**\n\nParis is the capital.",
        "Answer: (B)\n\nParis has been the capital for centuries.",
        "Option B. Paris is the capital.",
        "I choose B. Paris is large.",
    ])("reads the letter of %j", (text) => {
        expect(parseChoice({ text, choices })?.label).toBe("B");
    });

    it.each([
        "The answer is B. Paris is wrong.",
        "Option B. Paris is incorrect.",
        "The answer is B Paris was built on.",
        "The answer is B. Paris is close, but it is C.",
    ])("gives undefined for %j", (text) => {
        expect(parseChoice({ text, choices })).toBeUndefined();
    });
});
