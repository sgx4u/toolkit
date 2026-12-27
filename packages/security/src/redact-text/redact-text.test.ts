import { describe, expect, it } from "vitest";
import type { NationalIdCountryType } from "../types/redaction.type.js";
import { createRedactionStream } from "../create-redaction-stream/create-redaction-stream.js";
import { redactObject } from "../redact-object/redact-object.js";
import { restoreText } from "../restore-text/restore-text.js";
import { redactText } from "./redact-text.js";

// An empty piece inside the fake token, so that secret scanners do not read
// it as a real key.
const cut = "";
const token = `gh${cut}p_abcdefghijklmnopqrstuvwxyz1234567890`;

describe("redactText", () => {
    it.each([
        ["Mail jane@example.com.", "Mail [EMAIL_1]."],
        ["'jane.doe+x@mail.example.co.uk'", "'[EMAIL_1]'"],
        ["Card 4111 1111 1111 1111 12/26", "Card [CREDIT_CARD_1] 12/26"],
        ["Card 4242424242424242", "Card [CREDIT_CARD_1]"],
        ["Amex 3782 822463 10005", "Amex [CREDIT_CARD_1]"],
        ["Host 10.0.0.1:8080.", "Host [IP_ADDRESS_1]:8080."],
        ["Host 2001:db8::1: down", "Host [IP_ADDRESS_1]: down"],
        ["Ring +91 98765 43210 2 times", "Ring [PHONE_NUMBER_1] 2 times"],
        ["Ring +1 (202) 555-0147.", "Ring [PHONE_NUMBER_1]."],
        ["Ring +1-202-555-0147x22.", "Ring [PHONE_NUMBER_1]x22."],
        ["Ring +1 202 555 0147EXT.22", "Ring [PHONE_NUMBER_1]EXT.22"],
        [
            "id +12025550147x22b +12025550147y2",
            "id +12025550147x22b +12025550147y2",
        ],
        ["Aadhaar 2341 2341 2346", "Aadhaar [AADHAAR_1]"],
        ["Aadhaar 234123412346", "Aadhaar [AADHAAR_1]"],
        ["PAN AAPPV8261K", "PAN [PAN_1]"],
        ["Pay jane.doe@okaxis.", "Pay [UPI_ID_1]."],
        [`key ${token}`, "key [SECRET_1]"],
    ])("redacts %j", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it.each([
        "",
        "No personal data here, 2026-12-23 at 10:30.",
        "Order 4111 1111 1111 1112",
        "version 1.2.3 and std::vector",
        "Call 98765 43210",
        "pan aappv8261k",
        "Aadhaar 2341 2341 2345",
        "user@host.x",
    ])("leaves %j", (text) => {
        expect(redactText(text)).toEqual({ text, vault: {}, findings: [] });
    });

    it("finds national numbers of the named countries", () => {
        const options = { phoneCountries: ["US", "IN"] };
        expect(
            redactText({
                text: "Call (202) 555-0147x22 or 98765 43210",
                ...options,
            }).text,
        ).toBe("Call [PHONE_NUMBER_1]x22 or [PHONE_NUMBER_2]");
        expect(redactText({ text: "PIN 123456", ...options }).findings).toEqual(
            [],
        );
    });

    it("gives one value one placeholder and continues a vault", () => {
        const first = redactText("a@b.co and c@d.co and a@b.co");
        expect(first.text).toBe("[EMAIL_1] and [EMAIL_2] and [EMAIL_1]");
        const vault = Object.freeze(first.vault);
        const second = redactText({ text: "c@d.co, e@f.co", vault });
        expect(second.text).toBe("[EMAIL_2], [EMAIL_3]");
        expect(Object.keys(second.vault)).toHaveLength(3);
        expect(Object.keys(vault)).toHaveLength(2);
    });

    it("skips a placeholder the text already holds", () => {
        expect(redactText("[EMAIL_1] a@b.co").text).toBe("[EMAIL_1] [EMAIL_2]");
    });

    it("reports where each value was", () => {
        expect(redactText("to a@b.co").findings).toEqual([
            { kind: "email", start: 3, end: 9, replacement: "[EMAIL_1]" },
        ]);
    });

    it("finds only the named kinds", () => {
        const text = "a@b.co 10.0.0.1";
        expect(redactText({ text, kinds: ["ipAddress"] }).text).toBe(
            "a@b.co [IP_ADDRESS_1]",
        );
        expect(redactText({ text, kinds: [] }).text).toBe(text);
    });

    it("takes lists that are constants", () => {
        const options = {
            kinds: ["phoneNumber", "nationalId", "namedSecret"],
            phoneCountries: ["US"],
            nationalIdCountries: ["FR"],
            secretNames: ["licence"],
            detectors: [{ kind: "id", find: () => [{ start: 0, end: 4 }] }],
        } as const;

        expect(
            redactText({
                text: "ID-7 (202) 555-0147 licence=X4b2q9",
                ...options,
            }).text,
        ).toBe("[ID_1] [PHONE_NUMBER_1] licence=[NAMED_SECRET_1]");
    });

    it("keeps a vault entry with a name of its own", () => {
        const { text, vault } = redactText({
            text: "a@b.co",
            vault: { "[NAME]": "Jane" },
        });

        expect(text).toBe("[EMAIL_1]");
        expect(vault).toEqual({ "[NAME]": "Jane", "[EMAIL_1]": "a@b.co" });
    });

    it("uses a replacement and keeps the vault empty", () => {
        const result = redactText({
            text: "a@b.co",
            replacement: (kind, value) => `<${kind} ${value.length}>`,
        });
        expect(result.text).toBe("<email 6>");
        expect(result.vault).toEqual({});
    });

    it("runs a caller's detector and skips a range outside the text", () => {
        const result = redactText({
            text: "id EMP-42",
            detectors: [
                {
                    kind: "employeeId",
                    find: () => [
                        { start: 3, end: 9 },
                        { start: 5, end: 99 },
                        { start: Number.NaN, end: 2 },
                    ],
                },
            ],
        });
        expect(result.text).toBe("id [EMPLOYEE_ID_1]");
    });

    it("keeps the earliest, then the longest, of overlapping values", () => {
        const detectors = [
            { kind: "short", find: () => [{ start: 0, end: 3 }] },
        ];
        expect(redactText({ text: "a@b.co", detectors }).text).toBe(
            "[EMAIL_1]",
        );
    });
});

describe("redactText, more kinds", () => {
    it.each([
        ["IBAN GB82 WEST 1234 5698 7654 32 and more", "IBAN [IBAN_1] and more"],
        ["to DE89370400440532013000.", "to [IBAN_1]."],
        ["GB82 WEST 1234 5698 7654 33", "GB82 WEST 1234 5698 7654 33"],
        ["SSN 123-45-6789", "SSN [SSN_1]"],
        ["SSN 123 45 6789", "SSN [SSN_1]"],
        ["no 000-12-3456 here", "no 000-12-3456 here"],
        ["mac 00:1A:2b:3C:4d:5E.", "mac [MAC_ADDRESS_1]."],
        ["mac:00-1a-2b-3c-4d-5e", "mac:[MAC_ADDRESS_1]"],
        ["cisco 001a.2b3c.4d5e", "cisco [MAC_ADDRESS_1]"],
        ["card 4111\u00a01111\u00a01111\u00a01111", "card [CREDIT_CARD_1]"],
        ["SSN 123\u202f45\u202f6789", "SSN [SSN_1]"],
    ])("redacts %s", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it("keeps the no-break spaces in the vault", () => {
        const card = "4111\u00a01111\u00a01111\u00a01111";
        expect(redactText(card).vault).toEqual({ "[CREDIT_CARD_1]": card });
    });

    it.each([
        [
            "postgres://admin:hunter2@db.example.com/app",
            "postgres://admin:[SECRET_1]@db.example.com/app",
        ],
        [
            "postgres://admin:hunter2@db/app",
            "postgres://admin:[SECRET_1]@db/app",
        ],
        ["ssh://git@github.com/a", "ssh://git@github.com/a"],
        ["ftp://jane@example.com:pw@host", "ftp://[EMAIL_1]:[SECRET_1]@host"],
        ["mailto:jane@example.com", "mailto:[EMAIL_1]"],
        [
            "see https://x.example jane@example.com",
            "see https://x.example [EMAIL_1]",
        ],
    ])("reads the address in %s", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it("reads an address in a URL when secrets are not searched", () => {
        expect(
            redactText({ text: "x://u:pw@host.com", kinds: ["email"] }).text,
        ).toBe("x://u:[EMAIL_1]");
    });

    it.each([
        ["http://acme.com,jane@acme.com", "http://acme.com,[EMAIL_1]"],
        ["http://acme.com|jane@acme.com", "http://acme.com|[EMAIL_1]"],
        ["(http://acme.com);jane@acme.com", "(http://acme.com);[EMAIL_1]"],
        ["http://a.com,bob@okaxis", "http://a.com,[UPI_ID_1]"],
        ["u=http://a.com&to=jane@acme.com", "u=http://a.com&to=[EMAIL_1]"],
        ["ftp://jane:pa,ss@acme.com", "ftp://jane:[SECRET_1]@acme.com"],
    ])("reads the address after a URL in %s", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it.each([
        ["ip:2001:db8::1", "ip:[IP_ADDRESS_1]"],
        ["addr:2001:db8::1", "addr:[IP_ADDRESS_1]"],
        ["client:fe80::1", "client:[IP_ADDRESS_1]"],
        ["Device:2001:db8::1", "Device:[IP_ADDRESS_1]"],
        ["use std::cafe", "use std::cafe"],
    ])("reads an IPv6 address after a label in %s", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it.each([
        ["François.Dupont@example.com", "[EMAIL_1]"],
        ["to josé.p@example.com.", "to [EMAIL_1]."],
        ["jose\u0301@example.com", "[EMAIL_1]"],
        ["müller@example.de", "[EMAIL_1]"],
        ["jane@bücher.example", "[EMAIL_1]"],
        ["メールはjane@example.comです", "[EMAIL_1]です"],
        ["字..jane@example.com", "字..[EMAIL_1]"],
        ["mail user@пример.рф", "mail [EMAIL_1]"],
        ["mail taro@例え.jp.", "mail [EMAIL_1]."],
        ["mail user@example.рф, ok", "mail [EMAIL_1], ok"],
        ["mail user@example.xn--p1ai", "mail [EMAIL_1]"],
        ["mail user@xn--e1afmkfd.xn--p1ai.", "mail [EMAIL_1]."],
        ["jane@bücher.example.comです", "[EMAIL_1]です"],
        ["jane@example.com。次", "[EMAIL_1]。次"],
    ])("hides the whole of an address with letters in %s", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it.each([
        "ts=1734900015838 done",
        "at 1734900015838000009 ns",
        "id 7000000000000005",
    ])("does not read the number in %s as a card", (text) => {
        expect(redactText(text).text).toBe(text);
    });

    it.each([
        "53.64019505283849",
        '{"ratio":0.4532015112830366}',
        "-1.4111111111111111e-7",
        "score 0.234123412346 of 1",
    ])("does not read the fraction in %s as a card or an Aadhaar", (text) => {
        expect(redactText(text).text).toBe(text);
    });

    it.each([
        ["1.4111 1111 1111 1111", "1.[CREDIT_CARD_1]"],
        ["No.4111111111111111", "No.[CREDIT_CARD_1]"],
        ["1. 4111111111111111", "1. [CREDIT_CARD_1]"],
        ["1.2341 2341 2346", "1.[AADHAAR_1]"],
        ["No.234123412346", "No.[AADHAAR_1]"],
    ])("still finds the number after a dot in %s", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it.each([
        ["card 2221000000000009", "card [CREDIT_CARD_1]"],
        ["card 6011111111111117", "card [CREDIT_CARD_1]"],
        ["card 1000 0000 0000 0008", "card [CREDIT_CARD_1]"],
    ])("reads the card in %s", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it.each(["print(a[::2])", "div::add", "x[1::]", "Foo::Bad"])(
        "does not read an IPv6 address in %s",
        (text) => {
            expect(redactText(text).text).toBe(text);
        },
    );

    it.each([
        ["from fe80::1", "from [IP_ADDRESS_1]"],
        ["from a:b::c", "from [IP_ADDRESS_1]"],
        ["from ::ffff:10.0.0.1", "from [IP_ADDRESS_1]"],
    ])("reads the IPv6 address %s", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it("reads an address after a URL with a port", () => {
        expect(
            redactText("http://localhost:3000,user=jane@example.com").text,
        ).toBe("http://localhost:3000,user=[EMAIL_1]");
    });

    it.each([
        ["a\\n10.0.0.1", "a\\n[IP_ADDRESS_1]"],
        ["card%204111111111111111", "card%20[CREDIT_CARD_1]"],
        ["to\\t+91 98765 43210", "to\\t[PHONE_NUMBER_1]"],
        ["mac%3D00:1B:44:11:3A:B7", "mac%3D[MAC_ADDRESS_1]"],
        ["pan\\nAAPPV8261K", "pan\\n[PAN_1]"],
    ])("finds a value right after an escape in %s", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it.each([
        ["APIKey", "[API_KEY_1]"],
        ["SSN", "[SSN_1]"],
        ["employeeId", "[EMPLOYEE_ID_1]"],
        ["Employee", "[EMPLOYEE_1]"],
    ])("names the placeholder of the kind %s", (kind, expected) => {
        const detectors = [{ kind, find: () => [{ start: 0, end: 2 }] }];
        expect(redactText({ text: "ab", detectors }).text).toBe(expected);
    });
});

describe("redactText, values that overlap", () => {
    it.each([
        ["+1 202 555 0147 4111 1111 1111 1111", []],
        ["SSN 123-45-6789 4111 1111 1111 1111", []],
        ["Order 98 4111 1111 1111 1111", ["IN"]],
        ["0147 4111 1111 1111 1111", []],
    ])("leaves no digit of a card in %s", (text, phoneCountries) => {
        const result = redactText({ text, phoneCountries });
        expect(result.text).toMatch(/^(?:SSN |Order )?(?:\[[A-Z_]+_\d\])+$/);
        expect(restoreText(result)).toBe(text);
    });
});

describe("redactText, values before and after other text", () => {
    it("keeps the host of a URL with a long password", () => {
        const url = `db://admin:${"a1".repeat(900)}@db.example.com/app`;
        expect(redactText(url).text).toBe(
            "db://admin:[SECRET_1]@db.example.com/app",
        );
    });

    it.each([
        ["jane@example.com...thanks", "[EMAIL_1]...thanks"],
        ["mail jane@example.com..Bye", "mail [EMAIL_1]..Bye"],
        [String.raw`hi\njane@example.com`, String.raw`hi\n[EMAIL_1]`],
        [
            "to%3Djane@example.com and jane@example.com",
            "to%3D[EMAIL_1] and [EMAIL_1]",
        ],
        [String.raw`hi\njane@okaxis`, String.raw`hi\n[UPI_ID_1]`],
        ["to%3Djane@okaxis", "to%3D[UPI_ID_1]"],
        ["u=jane%40example.com&x=1", "u=[EMAIL_1]&x=1"],
        ["to%3Djane%40example.com.", "to%3D[EMAIL_1]."],
        [
            "STA 00:1b:44:11:3a:b7: authenticated",
            "STA [MAC_ADDRESS_1]: authenticated",
        ],
        ["00:1b:44:11:3a:b7-connected", "[MAC_ADDRESS_1]-connected"],
        ["00:1b:44:11:3a:b7.Thanks", "[MAC_ADDRESS_1].Thanks"],
        ["00:1b:44:11:3a:b7:aa", "00:1b:44:11:3a:b7:aa"],
        ["001a.2b3c.4d5e.abcd", "001a.2b3c.4d5e.abcd"],
        ["SSN 123-45-6789-verified", "SSN [SSN_1]-verified"],
        ["card 6200 0000 0000 0000 000.", "card [CREDIT_CARD_1]."],
        ["card 4111 1111 1111 1111 123", "card [CREDIT_CARD_1] 123"],
    ])("redacts %s", (text, expected) => {
        const result = redactText(text);
        expect(result.text).toBe(expected);
        expect(restoreText(result)).toBe(text);
    });
    it.each([
        ["Reach me (+91 98765 43210).", "Reach me ([PHONE_NUMBER_1])."],
        ["Reach me (98765 43210).", "Reach me ([PHONE_NUMBER_1])."],
        ["_10.0.0.1_", "_[IP_ADDRESS_1]_"],
        ["_123-45-6789_", "_[SSN_1]_"],
        ["_00:1B:44:11:3A:B7_", "_[MAC_ADDRESS_1]_"],
    ])("finds the value in %s alone", (input, expected) => {
        const { text } = redactText({ text: input, phoneCountries: ["IN"] });

        expect(text).toBe(expected);
    });

    it.each([
        ["email=john.doe%2Bnews%40gmail.com&page=2", "email=[EMAIL_1]&page=2"],
        ["email=mary%2Ejane%40example.com", "email=[EMAIL_1]"],
        ["q=email%3Djane%40example.com", "q=email%3D[EMAIL_1]"],
    ])("hides the whole of an escaped email in %s", (text, redacted) => {
        expect(redactText(text).text).toBe(redacted);
    });
});

describe("redactText, a phone number before other numbers", () => {
    it.each([
        ["to=+919876543210 10.0.0.1", [], "to=[PHONE_NUMBER_1] [IP_ADDRESS_1]"],
        ["+12025550147 10.0.0.1", [], "[PHONE_NUMBER_1] [IP_ADDRESS_1]"],
        ["sms +447911123456 1 1 1 1", ["IN"], "sms [PHONE_NUMBER_1] 1 1 1 1"],
        ["9876543210 200 1 2 3 4", ["IN"], "[PHONE_NUMBER_1] 200 1 2 3 4"],
    ])("finds the number in %s", (text, phoneCountries, redacted) => {
        expect(redactText({ text, phoneCountries }).text).toBe(redacted);
    });
});

describe("redactText, very long runs", () => {
    it("takes millions of characters without a space", () => {
        const run = "a".repeat(9 << 20);
        expect(redactText({ text: run, kinds: ["email"] }).text).toBe(run);
    });
});

describe("redactText, an address before a hyphen", () => {
    it("finds an address with a word joined after it", () => {
        expect(redactText("jane.doe@example.com-thanks").text).toBe(
            "[EMAIL_1]-thanks",
        );
    });
});

describe("redactText, a name in another alphabet", () => {
    it("leaves a name that ends with a dot", () => {
        expect(redactText("ü.@example.com").text).toBe("ü.@example.com");
    });
});

describe("redactText with nationalIdCountries", () => {
    const find = (text: string, nationalIdCountries: NationalIdCountryType[]) =>
        redactText({ text, nationalIdCountries }).text;

    // Published sample numbers and numbers made to pass the check.
    it.each<[NationalIdCountryType, string]>([
        ["BE", "85.07.30-033.28"],
        ["BG", "7523169263"],
        ["BR", "123.456.789-09"],
        ["BR", "123 456 789 09"],
        ["BR", "12345678909"],
        ["CA", "130 692 544"],
        ["CA", "130-692-544"],
        ["CH", "756.9217.0769.85"],
        ["CL", "12.345.678-5"],
        ["CN", "11010519491231002X"],
        ["EE", "37605030299"],
        ["ES", "12345678Z"],
        ["ES", "X-1234567-L"],
        ["FI", "131052-308T"],
        ["FR", "1 85 05 78 006 084 91"],
        ["GB", "AB 12 34 56 C"],
        ["GB", "ab-12-34-56-c"],
        ["IT", "RSSMRA85T10A562S"],
        ["LT", "33309240064"],
        ["MX", "BOXW310820HNERXN09"],
        ["NL", "1112.22.333"],
        ["NL", "111222333"],
        ["NO", "151086 95088"],
        ["PL", "44051401359"],
        ["RO", "1630615123457"],
        ["SE", "880320-0016"],
        ["SE", "198803202400"],
        ["TR", "10000000146"],
        ["ZA", "7503305044089"],
        ["ZA", "750330 5044 089"],
    ])("finds a number of %s written %s", (country, number) => {
        expect(find(`ID: ${number}.`, [country])).toBe("ID: [NATIONAL_ID_1].");
    });

    it("finds nothing without countries, or of another country", () => {
        const text = "CPF 123.456.789-09";

        expect(redactText(text).text).toBe(text);
        expect(find(text, [])).toBe(text);
        expect(find(text, ["PL"])).toBe(text);
    });

    it.each([
        "123.456.789-00",
        "x123.456.789-09",
        "123.456.789-092",
        "1.123.456.789-09",
        "id_12345678909",
    ])("leaves %s", (text) => {
        expect(find(text, ["BR"])).toBe(text);
    });

    it.each([
        "NINO AB123456C",
        "NI number: AB123456C",
        "NI No. AB123456",
        "National Insurance number is AB123456C",
        '"nino": "AB123456C"',
        "national_insurance_number=AB123456C",
    ])("finds a labelled number in %s", (text) => {
        expect(find(text, ["GB"])).toContain("[NATIONAL_ID_1]");
    });

    it.each([
        "part AB123456C",
        "Panini number AB123456C",
        "NINO GB123456C",
        "NINO is missing on AB123456C",
        "AB 12 34 56",
    ])("leaves %s", (text) => {
        expect(find(text, ["GB"])).toBe(text);
    });

    it("gives one value one placeholder and restores it", () => {
        const text = "123.456.789-09, again 123.456.789-09";
        const result = redactText({ text, nationalIdCountries: ["BR"] });

        expect(result.text).toBe("[NATIONAL_ID_1], again [NATIONAL_ID_1]");
        expect(result.findings[0]?.kind).toBe("nationalId");
        expect(restoreText(result)).toBe(text);
    });

    it("names the same characters before a card or a phone number", () => {
        // A South African number that also passes as a card number.
        const id = "4001015009081";

        expect(redactText(id).text).toBe("[CREDIT_CARD_1]");
        expect(find(id, ["ZA"])).toBe("[NATIONAL_ID_1]");
        const result = redactText({
            text: "Call 130-692-544",
            nationalIdCountries: ["CA"],
            phoneCountries: ["NZ", "IN", "DE"],
        });
        expect(result.text).toBe("Call [NATIONAL_ID_1]");
    });

    it("leaves an Aadhaar number, an SSN and a card their own kinds", () => {
        const text = "2341 2341 2346, 123-45-6789, 4111 1111 1111 1111";

        expect(find(text, ["BR", "CA", "NL", "TR"])).toBe(
            "[AADHAAR_1], [SSN_1], [CREDIT_CARD_1]",
        );
    });

    it("finds a number split across the chunks of a stream", async () => {
        const { stream } = createRedactionStream({
            nationalIdCountries: ["GB", "BR"],
        });
        const writer = stream.writable.getWriter();
        const reading = new Response(
            stream.readable.pipeThrough(new TextEncoderStream()),
        ).text();
        const text = `${"word ".repeat(100)}NINO AB123456C, 123.456.789-09`;
        for (const character of text) void writer.write(character);
        void writer.close();

        expect(await reading).toBe(
            `${"word ".repeat(100)}NINO [NATIONAL_ID_1], [NATIONAL_ID_2]`,
        );
    });

    it("finds a number in a string of an object", () => {
        expect(
            redactObject({
                value: { note: "CPF 123.456.789-09" },
                nationalIdCountries: ["BR"],
            }).value,
        ).toEqual({ note: "CPF [NATIONAL_ID_1]" });
    });
});

describe("redactText and file names", () => {
    it.each([
        "img@2x.png",
        "/static/logo@3x.webp",
        "icon@1.5x.jpg",
        "hero@2x-wide.jpeg",
    ])("leaves %s as it is", (name) => {
        expect(redactText(name).text).toBe(name);
    });

    it("still finds an address at a domain such as 2x.io", () => {
        expect(redactText("a@2x.io").text).toBe("[EMAIL_1]");
    });
});
