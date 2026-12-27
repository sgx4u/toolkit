import { describe, expect, it } from "vitest";
import { parseVcards } from "./parse-vcards.js";

/** Reads one card with these lines. */
const read = (...lines: string[]) =>
    parseVcards(["BEGIN:VCARD", ...lines, "END:VCARD", ""].join("\r\n"))[0];

describe("parseVcards", () => {
    it("reads an iCloud card with groups, folds and an escaped note", () => {
        expect(
            read(
                "VERSION:3.0",
                "PRODID:-//Apple Inc.//iOS 18//EN",
                "N:Lovelace;Ada;King;Dr.;",
                "FN:Dr. Ada King Lovelace",
                "NICKNAME:Countess",
                "ORG:Analytical Engines\\, Ltd;Research;",
                "TITLE:Analyst",
                "item1.EMAIL;type=INTERNET;type=pref:ada@example.com",
                "item1.X-ABLabel:_$!<HomePage>!$_",
                "TEL;type=CELL;type=VOICE;type=pref:+44 20 7946 0958",
                'TEL;type="HOME,FAX":020 7946 0959',
                "item2.ADR;type=HOME:;;12 St James's Sq\\nFlat 3;London;;SW1Y 4LB;UK",
                "item3.URL:https\\://example.com/a",
                "BDAY;X-APPLE-OMIT-YEAR=1604;value=date:1604-12-10",
                "NOTE:One\\nTwo\\; th",
                " ree",
                "CATEGORIES:Friends,Work\\, old",
                "UID:42",
                "REV:2026-01-01T00:00:00Z",
            ),
        ).toEqual({
            name: "Dr. Ada King Lovelace",
            nameParts: {
                prefix: "Dr.",
                given: "Ada",
                middle: "King",
                family: "Lovelace",
            },
            nickname: "Countess",
            organization: "Analytical Engines, Ltd",
            department: "Research",
            title: "Analyst",
            emails: [{ value: "ada@example.com", isPreferred: true }],
            phones: [
                {
                    value: "+44 20 7946 0958",
                    types: ["cell"],
                    isPreferred: true,
                },
                { value: "020 7946 0959", types: ["home", "fax"] },
            ],
            addresses: [
                {
                    street: "12 St James's Sq\nFlat 3",
                    city: "London",
                    postalCode: "SW1Y 4LB",
                    country: "UK",
                    types: ["home"],
                },
            ],
            urls: ["https://example.com/a"],
            birthday: "--12-10",
            note: "One\nTwo; three",
            categories: ["Friends", "Work, old"],
            id: "42",
        });
    });

    it("reads version 2.1 with quoted-printable text", () => {
        expect(
            read(
                "VERSION:2.1",
                "N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:M=C3=BCller;J=C3=BCrgen;;;",
                "TEL;CELL;PREF:123",
                "NOTE;ENCODING=QUOTED-PRINTABLE;CHARSET=ISO-8859-1:Gr=FC=",
                "=DFe=0D=0A=",
                "Ende=",
                "",
                "ORG;QUOTED-PRINTABLE;CHARSET=nonsense:Caf=C3=A9",
                "PHOTO;ENCODING=BASE64;JPEG:AAAA",
                " BBBB",
                "",
            ),
        ).toEqual({
            name: "Jürgen Müller",
            nameParts: { given: "Jürgen", family: "Müller" },
            phones: [{ value: "123", types: ["cell"], isPreferred: true }],
            note: "Grüße\nEnde",
            organization: "Café",
            photo: "data:image/jpeg;base64,AAAABBBB",
        });
    });

    it("reads version 4.0 with URIs", () => {
        expect(
            read(
                "VERSION:4.0",
                "FN:Ada",
                'TEL;VALUE=uri;PREF=1;TYPE="voice,home":tel:+1-555-0100',
                "EMAIL:mailto:ada@example.com",
                "BDAY:19901210T000000Z",
                "PHOTO:data:image/png;base64,AAAA",
            ),
        ).toEqual({
            name: "Ada",
            phones: [
                { value: "+1-555-0100", types: ["home"], isPreferred: true },
            ],
            emails: [{ value: "ada@example.com" }],
            birthday: "1990-12-10",
            photo: "data:image/png;base64,AAAA",
        });
    });

    it.each([
        [["ORG:Acme", "EMAIL:a@example.com"], "Acme"],
        [["EMAIL:a@example.com"], "a@example.com"],
        [["N:Lovelace;Ada;;;"], "Ada Lovelace"],
        [["FN:", "TITLE:Analyst"], ""],
    ])("gives a card with %j the name %j", (lines, name) => {
        expect(read(...lines)?.name).toBe(name);
    });

    it("leaves out what is empty or cannot be read", () => {
        expect(
            read(
                "FN:Ada",
                "N:;;;;",
                "TEL:",
                "EMAIL:",
                "ADR:;;;;;;",
                "CATEGORIES:",
                "URL:",
                "BDAY:soon",
                "PHOTO;VALUE=uri:file:///a.png",
                "X-SOCIALPROFILE:a",
                "no colon",
            ),
        ).toEqual({ name: "Ada" });
    });

    it("reads several cards, also when an end is missing", () => {
        const text =
            "\uFEFFbegin:vcard\nfn:A\nBEGIN:VCARD\nFN:B\nEND:VCARD\nFN:lost\nBEGIN:VCARD\nFN:C";

        expect(parseVcards(text).map(({ name }) => name)).toEqual([
            "A",
            "B",
            "C",
        ]);
        expect(parseVcards("Hello")).toEqual([]);
    });

    it.each([
        ["SHIFT_JIS", "=83A=83C", "アイ"],
        ["Big5", "=A4@", "一"],
    ])(
        "reads a %s character with a byte written as itself",
        (charset, value, name) => {
            const line = `FN;CHARSET=${charset};ENCODING=QUOTED-PRINTABLE:${value}`;

            expect(read("VERSION:2.1", line)?.name).toBe(name);
        },
    );

    it("keeps the space a line of version 2.1 is folded at", () => {
        const card = (version: string): string =>
            `BEGIN:VCARD\nVERSION:${version}\nNOTE:a long\n note\nTEL;CELL;\n HOME:1\nEND:VCARD\n`;
        const [old, next, unmarked] = parseVcards(
            card("2.1") +
                card("3.0") +
                "BEGIN:VCARD\nNOTE:mid\n dle\nEND:VCARD",
        );
        expect(old!.note).toBe("a long note");
        expect(old!.phones).toEqual([{ value: "1", types: ["cell", "home"] }]);
        expect(next!.note).toBe("a longnote");
        expect(unmarked!.note).toBe("middle");
    });

    it("follows a soft line break in a folded line", () => {
        expect(
            read("FN;ENCODING=QUOTED-PRINTABLE:abcdef", " ghi=", "jk")?.name,
        ).toBe("abcdefghijk");
    });

    it("keeps the backslashes of version 2.1", () => {
        expect(
            read(
                "VERSION:2.1",
                "FN:Ada",
                String.raw`NOTE:C:\new\;AC\DC`,
                String.raw`ORG;ENCODING=QUOTED-PRINTABLE:C:=5Cnew\;x;Lab`,
            ),
        ).toEqual({
            name: "Ada",
            note: String.raw`C:\new;AC\DC`,
            organization: String.raw`C:\new;x`,
            department: "Lab",
        });
    });
});
