import { describe, expect, it } from "vitest";
import { getPasswordStrength } from "./get-password-strength.js";

describe("getPasswordStrength", () => {
    it("knows common passwords", () => {
        expect(getPasswordStrength("password")).toEqual({
            score: 0,
            guessesLog10: 0,
            reasons: ["commonPassword"],
        });
        expect(getPasswordStrength("123456").score).toBe(0);
        expect(getPasswordStrength("qwerty").score).toBe(0);
        expect(getPasswordStrength("PASSWORD").guessesLog10).toBeCloseTo(
            Math.log10(2),
        );
    });

    it("scores empty text 0", () => {
        expect(getPasswordStrength("")).toEqual({
            score: 0,
            guessesLog10: 0,
            reasons: ["empty"],
        });
    });

    it.each([
        ["p@ssw0rd", ["commonPassword", "letterSwap"]],
        ["1l0veyou", ["commonPassword", "letterSwap"]],
        ["drowssap", ["commonPassword", "reversed"]],
        ["!@#$%^&*(", ["keyboardWalk"]],
        ["aaaaaaaa", ["repeat"]],
        ["iloveyouiloveyou", ["repeat", "commonPassword"]],
        ["abcdefgh", ["sequence"]],
        ["97531", ["sequence"]],
        ["1995", ["year"]],
        ["12/04/1987", ["date"]],
        ["1987-04-12", ["date"]],
        ["x7$kQ2!pLw", []],
    ])("names the reasons of %s", (text, reasons) => {
        expect(getPasswordStrength(text).reasons).toEqual(reasons);
    });

    // The numbers zxcvbn 4.4.2 gives, for passwords whose parts do not
    // depend on its word lists.
    it.each([
        ["qwER43@!", 7.96, 2],
        ["!@#$%^&*", 3.78, 1],
        ["aaaaaaaa", 1.99, 0],
        ["abcdefgh", 1.52, 0],
        ["zyxwv", 1.61, 0],
        ["19870412", 4.15, 1],
        ["12.4.87", 4.76, 1],
        ["040585", 4.18, 1],
        ["x7$kQ2!pLw", 10, 3],
        // Digits that can be cut into a date in several ways, or in none.
        ["2868", 3.86, 1],
        ["6862", 3.9, 1],
        ["8468", 4, 1],
        ["50550", 3.94, 1],
        ["73100", 3.98, 1],
        ["301272", 4.29, 1],
        ["659699", 6, 1],
        ["828020", 5.31, 1],
        ["28206626", 7.13, 2],
        [".0520", 4.61, 1],
        // Walks with Shift, a repeat inside, and steps to keys not side by side.
        ["6789(9(", 5.04, 1],
        ["066668", 5.69, 1],
        ["1wdv", 4, 1],
        ["qpzm", 4, 1],
        [" qw", 3, 0],
    ])("agrees with zxcvbn on %s", (text, guessesLog10, score) => {
        const strength = getPasswordStrength(text);

        expect(Math.abs(strength.guessesLog10 - guessesLog10)).toBeLessThan(
            0.06,
        );
        expect(strength.score).toBe(score);
    });

    it("counts the ways to choose which letters are written as signs", () => {
        expect(
            getPasswordStrength("$uccess").guessesLog10 -
                getPasswordStrength("success").guessesLog10,
        ).toBeCloseTo(Math.log10(3));
    });

    it("scores longer random text and passphrases higher", () => {
        expect(getPasswordStrength("correct horse battery staple").score).toBe(
            4,
        );
        expect(getPasswordStrength("x7$kQ2!pLwz").score).toBe(4);
    });

    it("counts each user input and each word of it as common", () => {
        const userInputs = ["Alice@Example.com"];

        expect(
            getPasswordStrength({ text: "alice1987", userInputs }).reasons,
        ).toEqual(["userInput", "year"]);
        expect(
            getPasswordStrength({ text: "alice@example.com", userInputs }),
        ).toEqual({ score: 0, guessesLog10: 0, reasons: ["userInput"] });
        expect(
            getPasswordStrength({ text: "elpmaxe", userInputs }).reasons,
        ).toEqual(["userInput", "reversed"]);
        expect(
            getPasswordStrength({ text: "alicealicealice", userInputs })
                .guessesLog10,
        ).toBeLessThan(getPasswordStrength("alicealicealice").guessesLog10);
    });

    it.each(["f0078411", "k1||3r", "(ookie", "{ookie", "[ookie", "<ookie"])(
        "lets signs of %s stand for different letters",
        (text) => {
            const { score, reasons } = getPasswordStrength(text);

            expect(score).toBe(0);
            expect(reasons).toEqual(["commonPassword", "letterSwap"]);
        },
    );

    it.each([
        ["\u00e9lodie1987", "\u00c9lodie"],
        ["\u00c9LODIE1987", "\u00e9lodie"],
        ["e\u0301lodie1987", "\u00c9lodie"],
        ["\u00e9lodie1987", "E\u0301lodie"],
        ["\u0430\u043d\u043d\u04301987", "\u0410\u043d\u043d\u0430"],
        [
            "\u092a\u094d\u0930\u093f\u092f\u093e1987",
            "\u092a\u094d\u0930\u093f\u092f\u093e \u0936\u0930\u094d\u092e\u093e",
        ],
        ["\u738b\u4f1f1987", "\u738b\u4f1f"],
        ["\uae40\uad6c1987", "\uae40\uad6c"],
    ])("finds the user input in %s", (text, userInput) => {
        const { score, reasons } = getPasswordStrength({
            text,
            userInputs: [userInput],
        });

        expect(reasons).toEqual(["userInput", "year"]);
        expect(score).toBe(1);
    });

    it.each([
        ["bo1987", "Bo"],
        ["o1987", "O'Brien"],
        ["\u738b1987", "\u738b"],
    ])("leaves the short word in %s alone", (text, userInput) => {
        expect(
            getPasswordStrength({ text, userInputs: [userInput] }).reasons,
        ).not.toContain("userInput");
    });

    // Random text costs 10 to the power of its length.
    it.each([
        ["x7$", 0],
        ["x7$k", 1],
        ["x7$kQ2", 1],
        ["x7$kQ2!", 2],
        ["x7$kQ2!p", 2],
        ["x7$kQ2!pL", 3],
        ["x7$kQ2!pLw", 3],
        ["x7$kQ2!pLwz", 4],
    ])("puts the limits just above round numbers: %s", (text, score) => {
        expect(getPasswordStrength(text).score).toBe(score);
    });

    it("reads only the first 100 characters", () => {
        const long = getPasswordStrength("a".repeat(150));

        expect(long.reasons).toEqual(["repeat", "truncated"]);
        expect(long.guessesLog10).toBe(
            getPasswordStrength("a".repeat(100)).guessesLog10,
        );
    });

    it("takes text outside ASCII", () => {
        expect(getPasswordStrength("\u03b1\u03b2\u03b3\u03b4").reasons).toEqual(
            ["sequence"],
        );
        expect(
            getPasswordStrength("\u{1f600}\u{1f601}").guessesLog10,
        ).toBeGreaterThan(0);
    });

    it("stays fast on the longest text it reads", () => {
        const started = performance.now();
        for (const part of ["ab1", "1901", "abcabd", "p@55"]) {
            getPasswordStrength(part.repeat(100));
        }

        expect(performance.now() - started).toBeLessThan(2000);
    });

    it("never rates a password higher because of the user inputs", () => {
        const userInputs = [
            "Alice Marie Johnson",
            "alice@example.com",
            "Acme Password Vault",
        ];
        expect(getPasswordStrength({ text: "PaSsWoRd", userInputs })).toEqual(
            getPasswordStrength("PaSsWoRd"),
        );
    });

    it("reads the start of a long user input", () => {
        const word = "zorblax";
        const read = (userInput: string) =>
            getPasswordStrength({ text: word, userInputs: [userInput] })
                .reasons;
        expect(read(`${" ".repeat(900)}${word}`)).toEqual(["userInput"]);
        expect(read(`${" ".repeat(1000)}${word}`)).toEqual([]);
    });
});
