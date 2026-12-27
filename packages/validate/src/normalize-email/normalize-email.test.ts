import { describe, expect, it } from "vitest";
import { normalizeEmail } from "./normalize-email.js";

describe("normalizeEmail", () => {
    it.each([
        ["Jane.Doe+news@Gmail.com", "janedoe@gmail.com"],
        ["j.a.n.e@googlemail.com", "jane@gmail.com"],
        ["Jane.Doe+news@Outlook.com", "jane.doe@outlook.com"],
        ["jane+a+b@hotmail.co.uk", "jane@hotmail.co.uk"],
        ["jane.doe+a@fastmail.com", "jane.doe@fastmail.com"],
        ["jane.doe+a@icloud.com", "jane.doe@icloud.com"],
        ["jane_doe-x+tag@pm.me", "janedoex@proton.me"],
        ["Jane.Doe@protonmail.com", "janedoe@proton.me"],
        ["nickname-keyword@yahoo.com", "nickname@yahoo.com"],
        ["jane.doe+a@yahoo.com", "jane.doe+a@yahoo.com"],
        ["Jane.Doe-x+news@Company.com", "jane.doe-x+news@company.com"],
        ["jane-doe@yahoo.co.jp", "jane-doe@yahoo.co.jp"],
        ["jane+news@outlook.in", "jane@outlook.in"],
        ["jane+news@outlook.com.br", "jane@outlook.com.br"],
        ["jane+news@outlook.co.id", "jane@outlook.co.id"],
        ["jane+news@outlook.ie", "jane@outlook.ie"],
        ["jane+news@hotmail.co.in", "jane@hotmail.co.in"],
        ["jane+news@live.in", "jane@live.in"],
        ["jane-news@yahoo.co.id", "jane@yahoo.co.id"],
        ["jane-news@yahoo.co.nz", "jane@yahoo.co.nz"],
        ["jane+news@outlook.co.uk", "jane+news@outlook.co.uk"],
        ["Aaa.+t@Outlook.com", "aaa.+t@outlook.com"],
        ["aaa.-news@yahoo.com", "aaa.-news@yahoo.com"],
    ])("writes %s as %s", (text, expected) => {
        expect(normalizeEmail(text)).toBe(expected);
        expect(normalizeEmail(expected)).toBe(expected);
    });

    it("never writes an empty name", () => {
        expect(normalizeEmail("+news@gmail.com")).toBe("+news@gmail.com");
        expect(normalizeEmail("_@proton.me")).toBe("_@proton.me");
    });

    it.each(["", "not-an-email", "user@localhost"])(
        "gives undefined for %j",
        (text) => {
            expect(normalizeEmail(text)).toBeUndefined();
        },
    );
});
