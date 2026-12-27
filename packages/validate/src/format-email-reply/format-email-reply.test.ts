import { describe, expect, it } from "vitest";
import { formatEmailReply } from "./format-email-reply.js";

const ownAddresses = ["help@acme.com"];

/** The addresses of a list, without the names. */
function listAddresses(list: { address: string }[]): string[] {
    return list.map(({ address }) => address);
}

describe("formatEmailReply", () => {
    it("answers the sender with the threading headers", () => {
        expect(
            formatEmailReply({
                from: "Jane <jane@x.com>",
                to: "help@acme.com",
                subject: "Invoice",
                messageId: "<2@x.com>",
                references: "<0@x.com>\r\n <1@x.com>",
                ownAddresses,
            }),
        ).toEqual({
            to: [{ name: "Jane", address: "jane@x.com" }],
            cc: [],
            subject: "Re: Invoice",
            inReplyTo: "<2@x.com>",
            references: "<0@x.com> <1@x.com> <2@x.com>",
        });
    });

    it("prefers Reply-To over From", () => {
        const reply = formatEmailReply({
            from: "no-reply@forms.com",
            replyTo: "Sam <sam@x.com>",
            ownAddresses,
        });

        expect(reply.to).toEqual([{ name: "Sam", address: "sam@x.com" }]);
    });

    it("answers the customer of a form mail sent as you", () => {
        const reply = formatEmailReply({
            from: "help@acme.com",
            to: "help@acme.com",
            replyTo: "sam@x.com",
            ownAddresses,
        });

        expect(listAddresses(reply.to)).toEqual(["sam@x.com"]);
    });

    it("answers From when Reply-To is your own or unreadable", () => {
        for (const replyTo of ["help@acme.com", "nobody"]) {
            const reply = formatEmailReply({
                from: "sam@x.com",
                replyTo,
                ownAddresses,
            });

            expect(listAddresses(reply.to)).toEqual(["sam@x.com"]);
        }
    });

    it("sends a reply to your own mail to its To", () => {
        const mail = {
            from: "Help <help@acme.com>",
            replyTo: "help@acme.com",
            to: "a@x.com, b@x.com",
            cc: "c@x.com",
            ownAddresses,
        };

        const single = formatEmailReply(mail);
        const all = formatEmailReply({ ...mail, replyAll: true });

        expect(listAddresses(single.to)).toEqual(["a@x.com", "b@x.com"]);
        expect(single.cc).toEqual([]);
        expect(listAddresses(all.to)).toEqual(["a@x.com", "b@x.com"]);
        expect(listAddresses(all.cc)).toEqual(["c@x.com"]);
    });

    it.each([
        "Ivan <ivan@pochta.xn--p1ai>",
        "José <josé@x.com>",
        "jane@corp.com <jane@mailer.io>",
        "Jane Doe [mailto:jane@x.com]",
        "help@acme.com, josé@x.com",
        "undisclosed",
        "",
    ])("does not answer the To of a mail from %j", (from) => {
        const reply = formatEmailReply({
            from,
            to: "help@acme.com, bob@other.org",
            ownAddresses,
        });

        expect(reply.to).toEqual([]);
        expect(reply.cc).toEqual([]);
    });

    it("does not answer the To of your mail with a refused Reply-To", () => {
        const reply = formatEmailReply({
            from: "help@acme.com",
            replyTo: "José <josé@x.com>",
            to: "bob@other.org",
            ownAddresses,
        });

        expect(reply.to).toEqual([]);
    });

    it("keeps To and Cc apart on reply-all, and each address once", () => {
        const reply = formatEmailReply({
            from: "Jane@X.com",
            to: "Team: help@acme.com, bob@y.org;, jane@x.com",
            cc: "BOB@y.org, Ann <ann@y.org>, HELP@acme.com, broken",
            replyAll: true,
            ownAddresses,
        });

        expect(reply.to).toEqual([
            { address: "Jane@X.com" },
            { address: "bob@y.org" },
        ]);
        expect(reply.cc).toEqual([{ name: "Ann", address: "ann@y.org" }]);
    });

    it("compares mailboxes as the provider reads them", () => {
        const reply = formatEmailReply({
            from: "sam@x.com",
            to: "Ac.Me+support@gmail.com",
            replyAll: true,
            ownAddresses: ["acme@gmail.com", "not an address"],
        });

        expect(listAddresses(reply.to)).toEqual(["sam@x.com"]);
    });

    it("moves the first copy to To when nobody else is left there", () => {
        const reply = formatEmailReply({
            from: "help@acme.com",
            cc: "a@x.com, b@x.com",
            replyAll: true,
            ownAddresses,
        });

        expect(listAddresses(reply.to)).toEqual(["a@x.com"]);
        expect(listAddresses(reply.cc)).toEqual(["b@x.com"]);
    });

    it("gives empty lists when there is nobody to answer", () => {
        const reply = formatEmailReply({
            from: "help@acme.com",
            to: "help@acme.com",
            cc: "a@x.com",
            ownAddresses,
        });

        expect(reply.to).toEqual([]);
        expect(reply.cc).toEqual([]);
    });

    it.each([
        [undefined, "Re:"],
        ["", "Re:"],
        ["Re: Plan", "Re: Plan"],
        ["AW: SV: re: Plan", "Re: Plan"],
        ["Fwd: Plan", "Re: Fwd: Plan"],
        ["[EXTERNAL] RE: Plan", "Re: [EXTERNAL] Plan"],
        ["Plan\r\nBcc: evil@x.com", "Re: Plan Bcc: evil@x.com"],
    ])("writes the subject %j as %j", (subject, expected) => {
        const reply = formatEmailReply({
            from: "sam@x.com",
            ...(subject === undefined ? {} : { subject }),
            ownAddresses,
        });

        expect(reply.subject).toBe(expected);
    });

    it("builds References from a single In-Reply-To id", () => {
        const mail = { from: "sam@x.com", messageId: "<2@x>", ownAddresses };

        expect(
            formatEmailReply({ ...mail, inReplyTo: "<1@x>" }).references,
        ).toBe("<1@x> <2@x>");
        expect(
            formatEmailReply({ ...mail, inReplyTo: "<0@x> <1@x>" }).references,
        ).toBe("<2@x>");
        expect(formatEmailReply(mail).references).toBe("<2@x>");
    });

    it("leaves both headers out without a Message-ID", () => {
        for (const messageId of ["", "abc", "a b@x"]) {
            const reply = formatEmailReply({
                from: "sam@x.com",
                messageId,
                references: "<1@x>",
                ownAddresses,
            });

            expect(reply).not.toHaveProperty("inReplyTo");
            expect(reply).not.toHaveProperty("references");
        }
    });

    it("reads an id without angle brackets", () => {
        const reply = formatEmailReply({
            from: "sam@x.com",
            messageId: " 2@x.com ",
            ownAddresses,
        });

        expect(reply.inReplyTo).toBe("<2@x.com>");
    });

    it("drops line breaks and text around ids", () => {
        const reply = formatEmailReply({
            from: "sam@x.com",
            messageId: "<2@x>\r\nBcc: evil@x.com",
            references: "junk <1@x> <2@x> <1@x>",
            ownAddresses,
        });

        expect(reply.inReplyTo).toBe("<2@x>");
        expect(reply.references).toBe("<1@x> <2@x>");
    });

    it("keeps the first id and the latest 19 of a long thread", () => {
        const references = Array.from(
            { length: 30 },
            (_, index) => `<${index}@x>`,
        ).join(" ");

        const reply = formatEmailReply({
            from: "sam@x.com",
            messageId: "<30@x>",
            references,
            ownAddresses,
        });
        const ids = reply.references!.split(" ");

        expect(ids).toHaveLength(20);
        expect(ids[0]).toBe("<0@x>");
        expect(ids[1]).toBe("<12@x>");
        expect(ids.at(-1)).toBe("<30@x>");
    });

    it("leaves an encoded word of a name as it is", () => {
        const reply = formatEmailReply({
            from: "=?utf-8?q?J=C3=BCrgen?= <j@x.com>",
            ownAddresses,
        });

        expect(reply.to).toEqual([
            { name: "=?utf-8?q?J=C3=BCrgen?=", address: "j@x.com" },
        ]);
    });
});
