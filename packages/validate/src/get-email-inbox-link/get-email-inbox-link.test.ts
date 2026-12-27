import { describe, expect, it } from "vitest";
import { emailInboxes } from "../data/email-inboxes.data.js";
import { emailMailboxRules } from "../data/email-mailbox-rules.data.js";
import { getEmailInboxLink } from "./get-email-inbox-link.js";

const gmail = { provider: "Gmail", url: "https://mail.google.com/mail/" };
const outlook = { provider: "Outlook", url: "https://outlook.live.com/mail/" };
const yahoo = { provider: "Yahoo Mail", url: "https://mail.yahoo.com/" };
const icloud = { provider: "iCloud Mail", url: "https://www.icloud.com/mail/" };
const proton = { provider: "Proton Mail", url: "https://mail.proton.me/" };
const fastmail = { provider: "Fastmail", url: "https://app.fastmail.com/" };

describe("getEmailInboxLink", () => {
    it.each([
        ["sam@gmail.com", gmail],
        ["sam@googlemail.com", gmail],
        ["sam@outlook.com", outlook],
        ["sam@hotmail.co.uk", outlook],
        ["sam@live.fr", outlook],
        ["sam@msn.com", outlook],
        ["sam@yahoo.com", yahoo],
        ["sam@yahoo.co.in", yahoo],
        ["sam@ymail.com", yahoo],
        ["sam@rocketmail.com", yahoo],
        ["sam@icloud.com", icloud],
        ["sam@me.com", icloud],
        ["sam@mac.com", icloud],
        ["sam@proton.me", proton],
        ["sam@pm.me", proton],
        ["sam@protonmail.ch", proton],
        ["sam@fastmail.com", fastmail],
        ["sam@fastmail.fm", fastmail],
    ])("gives the inbox of %s", (email, link) => {
        expect(getEmailInboxLink(email)).toEqual(link);
    });

    it("reads the domain in any case and keeps the address out of the link", () => {
        expect(getEmailInboxLink("Sam.Lee+news@GMail.COM")).toEqual(gmail);
    });

    it.each([
        "sam@acme.com",
        "sam@mail.gmail.com",
        "sam@yahoo.co.jp",
        "sam@aol.com",
        "gmail.com",
        "Sam <sam@gmail.com>",
        " sam@gmail.com",
        "",
    ])("gives undefined for %j", (text) => {
        expect(getEmailInboxLink(text)).toBeUndefined();
    });

    it("gives a separate object on each call", () => {
        const first = getEmailInboxLink("sam@gmail.com")!;
        first.url = "changed";

        expect(getEmailInboxLink("sam@gmail.com")).toEqual(gmail);
    });

    it("has one inbox for each mailbox rule", () => {
        const inboxCounts = emailMailboxRules.map(
            ({ domains }) =>
                emailInboxes.filter(({ domain }) => domains.includes(domain))
                    .length,
        );

        expect(inboxCounts).toEqual(emailMailboxRules.map(() => 1));
    });
});
