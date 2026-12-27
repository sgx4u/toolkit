import { describe, expect, it } from "vitest";
import {
    classifyNumberFormat,
    readFirstSection,
} from "./number-format.util.js";

describe("classifyNumberFormat", () => {
    it.each([
        ["yyyy-mm-dd", "date"],
        ["mmm-yy", "date"],
        ["mmmm", "date"],
        ["aaa", "date"],
        ["AAAA", "date"],
        ["bbbb", "date"],
        ["e", "date"],
        ["ggg", "date"],
        ["h:mm aaa", "date"],
        ["0 kg", "number"],
        ["0 days", "number"],
        ["0.0 USD", "number"],
        ["#,##0 SEK", "number"],
        ["h:mm:ss.000", "clock"],
        ["#,##0 g", "number"],
        ["GENERAL", "number"],
        ['[$-411]ggge"年"m"月"d"日";@', "date"],
        ["h:mm AM/PM", "clock"],
        ["mm:ss.0", "clock"],
        ["[$-F400]h:mm:ss", "clock"],
        ["[h]:mm:ss", "elapsed"],
        ["[mm]:ss", "elapsed"],
        ["[ss]", "elapsed"],
        ["General", "number"],
        ["#,##0.00", "number"],
        ['0 "days"', "number"],
        ["0\\d", "number"],
        ["0_d*s", "number"],
        ["[Red]0.00;[Blue]-0.00", "number"],
        ["0;dd", "number"],
        ["0.00E+00", "number"],
    ])("reads %j as %s", (code, kind) => {
        expect(classifyNumberFormat(code)).toBe(kind);
    });
});

describe("readFirstSection", () => {
    it("ends at a semicolon outside quotes and brackets", () => {
        expect(readFirstSection('0";"[;]\\;#;-0')).toBe("0#");
        expect(readFirstSection("[h]:mm[Red]_)")).toBe("[h]:mm");
    });

    it.each(['0"', "[h", '"a'])("gives no text for %j", (code) => {
        expect(readFirstSection(code)).toBe("");
    });
});
