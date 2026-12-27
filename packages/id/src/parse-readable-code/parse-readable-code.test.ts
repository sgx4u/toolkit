import { describe, expect, it } from "vitest";
import { createReadableCode } from "../create-readable-code/create-readable-code.js";
import { parseReadableCode } from "./parse-readable-code.js";

const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

describe("parseReadableCode", () => {
    it("reads what people type", () => {
        expect(parseReadableCode(" 7kq4–m9 xt\n")).toBe("7KQ4M9XT");
        expect(parseReadableCode("oOiI-lL00")).toBe("00111100");
    });

    it.each([
        "",
        "7KQ4M9X",
        "7KQ4M9XTA",
        "7KQ4M9XU",
        "7KQ4M9X!",
        "7KQ4M9Xſ",
        "7KQ4M9Xß",
        "7KQ4M9X\u{212A}",
        "7KQ4M9X\u0131",
    ])("gives undefined for %j", (text) => {
        expect(parseReadableCode(text)).toBeUndefined();
    });

    it("refuses every wrong character and every swap", () => {
        const options = { length: 31, hasCheckCharacter: true };
        const code = createReadableCode({ ...options, groupSize: 31 });
        const read = (text: string): string | undefined =>
            parseReadableCode({ text, ...options });

        expect(read(code)).toBe(code);
        for (let first = 0; first < code.length; first += 1) {
            for (const other of alphabet) {
                if (other === code[first]) continue;

                expect(
                    read(code.slice(0, first) + other + code.slice(first + 1)),
                ).toBeUndefined();
            }
            for (let second = first + 1; second < code.length; second += 1) {
                if (code[first] === code[second]) continue;

                const characters = [...code];
                characters[first] = code[second]!;
                characters[second] = code[first]!;
                expect(read(characters.join(""))).toBeUndefined();
            }
        }
    });

    it("refuses a bad length", () => {
        expect(() =>
            parseReadableCode({
                text: "0",
                length: 1,
                hasCheckCharacter: true,
            }),
        ).toThrow(RangeError);
        expect(() => parseReadableCode({ text: "a", length: 0 })).toThrow(
            RangeError,
        );
    });
});
