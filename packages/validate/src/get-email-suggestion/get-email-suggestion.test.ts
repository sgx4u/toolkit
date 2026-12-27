import { describe, expect, it } from "vitest";
import { emailProviderDomains } from "../data/email-providers.data.js";
import { freeEmailProviders } from "../data/free-email-providers.data.js";
import { getEmailSuggestion } from "./get-email-suggestion.js";

describe("getEmailSuggestion", () => {
    it.each([
        ["gmial.com", "gmail.com"],
        ["gmal.com", "gmail.com"],
        ["gmaill.com", "gmail.com"],
        ["gnail.com", "gmail.com"],
        ["gamil.com", "gmail.com"],
        ["GMIAL.com", "gmail.com"],
        ["gmail.co", "gmail.com"],
        ["gmail.con", "gmail.com"],
        ["gmail.cmo", "gmail.com"],
        ["gmial.con", "gmail.com"],
        ["hotmial.com", "hotmail.com"],
        ["hotmai.com", "hotmail.com"],
        ["yaho.com", "yahoo.com"],
        ["yahooo.com", "yahoo.com"],
        ["yaho.co.uk", "yahoo.co.uk"],
        ["outlok.com", "outlook.com"],
        ["iclod.com", "icloud.com"],
        ["protonmial.com", "protonmail.com"],
        ["live.con", "live.com"],
    ])("corrects %s to %s", (typed, expected) => {
        expect(getEmailSuggestion(`Sam.Lee+a@${typed}`)).toBe(
            `Sam.Lee+a@${expected}`,
        );
    });

    it.each(emailProviderDomains)("leaves the provider %s alone", (domain) => {
        expect(getEmailSuggestion(`sam@${domain}`)).toBeUndefined();
    });

    it.each(["outlook.co", "outlook.cm"])(
        "leaves the Outlook domain %s alone",
        (domain) => {
            expect(getEmailSuggestion(`sam@${domain}`)).toBeUndefined();
        },
    );

    it("suggests nothing for any domain on the free provider list", () => {
        const corrected = freeEmailProviders
            .split("\n")
            .filter((domain) => getEmailSuggestion(`sam@${domain}`));

        expect(corrected).toEqual([]);
    });

    it.each([
        "company.com",
        "cloud.com",
        "email.com",
        "gail.com",
        "google.com",
        "hail.com",
        "hey.co",
        "life.com",
        "line.com",
        "live.co",
        "love.com",
        "mail.co",
        "main.com",
        "mall.com",
        "me.co",
        "mx.gmial.com",
        "soho.com",
        "tmail.com",
        "yahoo.at",
        "yahoo.co.id",
        "yahoo.se",
        "hotmail.co.za",
        "hotmail.se",
        "live.se",
        "outlook.dk",
        "zmail.com",
    ])("gives nothing for the other domain %s", (domain) => {
        expect(getEmailSuggestion(`sam@${domain}`)).toBeUndefined();
    });

    it.each(["", "not-an-email", "gmial.com"])(
        "gives undefined for %j",
        (text) => {
            expect(getEmailSuggestion(text)).toBeUndefined();
        },
    );
});
