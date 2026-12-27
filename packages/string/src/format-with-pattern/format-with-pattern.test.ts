import { describe, expect, it } from "vitest";
import { formatWithPattern } from "./format-with-pattern.js";

describe("formatWithPattern", () => {
    it.each([
        ["123456789", "###-##-####", "123-45-6789"],
        ["1234", "###-##-####", "123-4"],
        ["123", "###-##-####", "123"],
        ["123-", "###-##-####", "123"],
        ["12 34 56 78 90", "##-##-##", "12-34-56"],
        ["5551234567", "+1 (###) ###-####", "+1 (555) 123-4567"],
        ["15551234567", "+1 (###) ###-####", "+1 (555) 123-4567"],
        ["+1 (55", "+1 (###) ###-####", "+1 (55"],
        ["9876543210", "+91 #####-#####", "+91 98765-43210"],
        ["919876543210", "+91 #####-#####", "+91 98765-43210"],
        ["+91 9876", "+91 #####-#####", "+91 9876"],
        ["9", "+91 #####-#####", "+9"],
        ["+9", "+91 #####-#####", "+9"],
        ["91", "+91 #####-#####", "+91"],
        ["98", "+91 #####-#####", "+91 98"],
        ["+", "+91 #####-#####", "+"],
        ["0", "07### ######", "0"],
        ["(", "(0##) ####", "("],
        ["07123456789", "07### ######", "07123 456789"],
        ["02079460958", "(0##) #### ####", "(020) 7946 0958"],
        ["07123456789", "(07###) ######", "(07123) 456789"],
        ["15551234567", "+1 (###) ###-####", "+1 (555) 123-4567"],
        ["9198765432", "+91 #####-#####", "+91 91987-65432"],
        ["+919", "+91 ###", "+91 9"],
        ["20", "2024-##", "20"],
        ["1555", "+1 (###) ###-####", "+1 (555"],
        ["9876543210", "91 #####-#####", "91 98765-43210"],
        ["25", "2024-##", "2024-25"],
        ["2024-05", "2024-##", "2024-05"],
        ["0712345678", "0### ######", "0712 345678"],
        ["119", "(##) 9####-####", "(11) 99"],
        ["11912345678", "(##) 9####-####", "(11) 91234-5678"],
        ["12", "(##)", "(12"],
        ["12)", "(##)", "(12)"],
        ["ab12cd", "AA-##", "ab-12"],
        ["a1b2", "**-**", "a1-b2"],
        ["e\u0301x", "A.A", "e\u0301.x"],
        ["12", "\\#\\A##", "#A12"],
        ["1", "#\\", "1"],
        ["1\\", "#\\", "1\\"],
        ["50kg", "## kg", "50 kg"],
        ["50 k", "## kg", "50 k"],
        ["123%", "##%", "12%"],
        ["12 %", "##%", "12%"],
        ["12", "##.00", "12"],
        ["12.00", "##.00", "12.00"],
        ["125", "##.00", "12"],
        ["", "##", ""],
        ["ab", "##", ""],
        ["12", "", ""],
        ["12", "--", ""],
    ])("formats %j as %j", (text, pattern, expected) => {
        expect(formatWithPattern({ text, pattern })).toBe(expected);
        expect(formatWithPattern({ text: expected, pattern })).toBe(expected);
    });

    const patterns = [
        "07### ######",
        "(07###) ######",
        "(0##) #### ####",
        "0### ######",
        "+1 (###) ###-####",
        "+91 #####-#####",
        "91 #####-#####",
        "+44 #### ######",
        "+91 ###",
        "2024-##",
        "###-##-####",
        "(##) 9####-####",
        "AA-##",
    ];

    it.each(patterns)("formats %j the same typed as pasted", (pattern) => {
        const random = createRandom(7);
        const own = pattern.slice(0, pattern.indexOf("#")).replace(/\D/gu, "");
        const slotCount = pattern.split("#").length - 1;
        for (let round = 0; round < 300; round += 1) {
            const digits = Array.from({ length: slotCount }, () =>
                String(random(10)),
            ).join("");
            // A whole number: the pattern's digits, then one for each slot.
            const typed = `${random(2) === 0 ? "+" : ""}${own}${digits}`;
            // A national number that does not begin with the pattern's digits.
            const national = own === "" || digits[0] !== own[0] ? digits : "";
            for (const text of [typed, national]) {
                let result = "";
                for (let length = 1; length <= text.length; length += 1) {
                    result = formatWithPattern({
                        text: result + text[length - 1]!,
                        pattern,
                    });
                    const part = text.slice(0, length);
                    // The start of a whole number that is as long as the
                    // slots reads as a number on its own when pasted.
                    const isNumberAlike =
                        text === typed &&
                        own !== "" &&
                        part.replace(/\D/gu, "").length === slotCount;
                    if (isNumberAlike) continue;
                    expect(result, `${text} at ${length}`).toBe(
                        formatWithPattern({ text: part, pattern }),
                    );
                }
            }
        }
    });

    it("takes a digit of the pattern that directly follows a filled slot", () => {
        expect(formatWithPattern({ text: "529", pattern: "#2##" })).toBe("529");
    });

    it("leaves a digit of the pattern to the slots without what stands before it", () => {
        expect(
            formatWithPattern({ text: "311220", pattern: "##/##/20##" }),
        ).toBe("31/12/2020");
    });
});

/** A repeatable source of whole numbers below a limit. */
function createRandom(seed: number): (limit: number) => number {
    let state = seed;

    return (limit) => {
        state = (state * 48_271) % 2_147_483_647;

        return state % limit;
    };
}

describe("formatWithPattern with digits of its own after a slot", () => {
    it("reads typed digits as the slots' alone", () => {
        const pattern = "##/##/20##";
        let typed = "";
        for (const key of "31122026") {
            typed = formatWithPattern({ text: typed + key, pattern });
        }

        expect(typed).toBe("31/12/2020");
        expect(formatWithPattern({ text: "31122026", pattern })).toBe(
            "31/12/2026",
        );
    });

    it.each(["##%", "(##)", "## kg", "##.00", "#\n"])(
        "lets a user delete %j from its end one key at a time",
        (pattern) => {
            let text = pattern.replaceAll("#", "5");
            expect(formatWithPattern({ text, pattern })).toBe(text);
            // The last character left is the first slot or a literal before it.
            while (/\d/u.test(text.slice(0, -1))) {
                text = text.slice(0, -1);
                expect(formatWithPattern({ text, pattern })).toBe(text);
            }
        },
    );
});
