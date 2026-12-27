import { describe, expect, it } from "vitest";
import type { RedactTextArgumentsType } from "./redact-text.type.js";
import { redactText } from "./redact-text.js";

// An empty piece inside the fake token, so that secret scanners do not read
// it as a real key.
const cut = "";

type ValueType = {
    text: string;
    hidden?: string;
    options?: Omit<RedactTextArgumentsType, "text">;
};

const values: Record<string, ValueType> = {
    email: { text: "jane@example.com" },
    upiId: { text: "bob@okaxis" },
    creditCard: { text: "4111 1111 1111 1111" },
    aadhaar: { text: "2341 2341 2346" },
    pan: { text: "AAPPV8261K" },
    iban: { text: "DE89370400440532013000" },
    ssn: { text: "123-45-6789" },
    nationalId: {
        text: "123.456.789-09",
        options: { nationalIdCountries: ["BR"] },
    },
    macAddress: { text: "00:1A:2B:3C:4D:5E" },
    ipv4: { text: "10.20.30.40" },
    ipv6: { text: "2001:db8::8a2e:1" },
    phoneNumber: { text: "+91 98765 43210" },
    nationalPhoneNumber: {
        text: "98765 43210",
        options: { phoneCountries: ["IN"] },
    },
    secret: { text: `gh${cut}p_abcdefghijklmnopqrstuvwxyz1234567890` },
    namedSecret: {
        text: "password=hunter2x",
        hidden: "hunter2x",
        options: { kinds: ["secret", "namedSecret"] },
    },
};

// What stands before and after a value.
const neighbours: Record<string, [string, string]> = {
    "a URL": ["https://example.com/a ", " https://example.com/a"],
    "a URL with no space": ["https://example.com", "https://example.com"],
    "a path of a URL": ["https://example.com/", "/a"],
    "a URL query": ["https://example.com/?q=", "&page=2"],
    "a line feed": ["https://example.com\n", "\nnext"],
    "a CRLF": ["https://example.com\r\n", "\r\nnext"],
    "a carriage return": ["https://example.com\r", "\rnext"],
    "a tab": ["https://example.com\t", "\tnext"],
    "a next line": ["https://example.com\u0085", "\u0085next"],
    "a line separator": ["https://example.com\u2028", "\u2028next"],
    "an escaped line feed": [String.raw`https://example.com\n`, "\\nnext"],
    "an escaped CRLF": [String.raw`https://example.com\r\n`, "\\r\\nnext"],
    "an escaped tab": [String.raw`https://example.com\t`, "\\tnext"],
    "a unicode escape": [String.raw`https://example.com\u000a`, "\\u000a"],
    "an encoded line feed": ["https://example.com%0A", "%0Anext"],
    "an encoded space": ["https://example.com%20", "%20next"],
    "an HTML break": ["https://example.com<br>", "<br>next"],
    "a CJK full stop": ["詳しくはhttps://example.com。", "。次"],
    "a fullwidth comma": ["see https://example.com，", "，次"],
    "an ideographic comma": ["https://example.com、", "、次"],
    "a fullwidth colon": ["https://example.com：", "：次"],
    "CJK brackets": ["https://example.com「", "」"],
    "fullwidth parentheses": ["https://example.com（", "）"],
    "CJK text": ["詳しくは ", "です"],
    parentheses: ["(http://acme.com)(", ")"],
    "square brackets": ["[http://acme.com][", "]"],
    braces: ["{http://acme.com}{", "}"],
    "angle brackets": ["<http://acme.com><", ">"],
    "double quotes": ['"http://acme.com""', '"'],
    "single quotes": ["'http://acme.com''", "'"],
    backticks: ["`", "`"],
    "curly quotes": ["http://acme.com“", "”"],
    "an equals sign": ["key=", "=next"],
    "a colon": ["key:", ":next"],
    "a comma": ["http://acme.com,", ",next"],
    "a semicolon": ["http://acme.com;", ";next"],
    "a pipe": ["http://acme.com|", "|next"],
    "a full stop": ["Done. ", ". Next"],
    "a JSON string": ['{"m":"', '"}'],
    "an email address": ["kim@example.org ", " kim@example.org"],
    "an email and a comma": ["kim@example.org,", ",kim@example.org"],
    "a card number": ["5555 5555 5555 4444, ", ", 5555 5555 5555 4444"],
    "a card and a comma": ["5555555555554444,", ",5555555555554444"],
    "a phone number": ["+1 202 555 0147; ", "; +1 202 555 0147"],
    "an IP address": ["192.168.0.1 ", " 192.168.0.1"],
};

// The pairs that are not found, on purpose.
const numbers = [
    "creditCard",
    "aadhaar",
    "pan",
    "iban",
    "ssn",
    "nationalId",
    "macAddress",
    "ipv4",
    "phoneNumber",
    "nationalPhoneNumber",
    "secret",
];
const left = new Set([
    // A number or a key that touches letters is part of a longer word.
    ...[...numbers, "ipv6"].map((name) => `${name} before a URL with no space`),
    ...numbers.map((name) => `${name} after a URL with no space`),
    // `scheme://name@host` is how a URL names a user.
    "email after a URL with no space",
    "upiId after a URL with no space",
    // Digits after a slash are the path of a URL, such as an ID.
    "nationalPhoneNumber after a path of a URL",
    // More text after a colon makes it one more group of an address.
    "ipv6 before a colon",
]);

const places = ["after", "before", "inside"] as const;

describe.each(Object.entries(values))(
    "redactText, %s beside its neighbours",
    (name, { text, hidden = text, options }) => {
        it.each(Object.entries(neighbours))(
            "next to %s",
            (neighbour, [before, after]) => {
                const inputs = {
                    after: before + text,
                    before: text + after,
                    inside: before + text + after,
                };
                for (const place of places) {
                    const output = redactText({
                        ...options,
                        text: inputs[place],
                    }).text;
                    // Inside stands for both sides at once.
                    const isLeft =
                        place === "inside"
                            ? left.has(`${name} after ${neighbour}`) ||
                              left.has(`${name} before ${neighbour}`)
                            : left.has(`${name} ${place} ${neighbour}`);
                    expect([place, output.includes(hidden)]).toEqual([
                        place,
                        isLeft,
                    ]);
                }
            },
        );
    },
);

describe("redactText, text around values", () => {
    it.each([
        [
            "詳しくはhttps://example.comはjane@example.com",
            "詳しくはhttps://[EMAIL_1]",
        ],
        [
            "https://example.com:8080。jane@example.com",
            "https://example.com:8080。[EMAIL_1]",
        ],
        [
            String.raw`see http://localhost:3000\njane@example.com`,
            String.raw`see http://localhost:3000\n[EMAIL_1]`,
        ],
        [
            "see http://localhost:3000%0Ajane@example.com",
            "see http://localhost:3000%0A[EMAIL_1]",
        ],
        ["ftp://u:pa%20ss@host.com", "ftp://u:[SECRET_1]@host.com"],
        ["ftp://u:pa。ss@host.com", "ftp://u:[SECRET_1]@host.com"],
        ["+1\u2011202\u2011555\u20110147", "[PHONE_NUMBER_1]"],
        ["+1\u2013202\u2013555\u20130147", "[PHONE_NUMBER_1]"],
        ["4111\u20131111\u20131111\u20131111", "[CREDIT_CARD_1]"],
        ["SSN 123\u201045\u22126789", "SSN [SSN_1]"],
        ["thanks\u2013jane@example.com", "thanks\u2013[EMAIL_1]"],
    ])("reads %j", (text, expected) => {
        expect(redactText(text).text).toBe(expected);
    });

    it.each([
        ["42,123.456.789-09", "42,[NATIONAL_ID_1]"],
        ["123.456.789-09,5", "[NATIONAL_ID_1],5"],
        ["1,12345678909", "1,12345678909"],
        ["12345678909,5", "12345678909,5"],
    ])("reads the identity number in the list %s", (text, expected) => {
        expect(redactText({ text, nationalIdCountries: ["BR"] }).text).toBe(
            expected,
        );
    });
});

describe("redactText, personal data after a URL with a port", () => {
    const separators = [",", ";", "|", "\t", " ", ")", "]", ",9,", ":", "&"];
    const values = [
        "jane@example.org",
        "jane%40example.org",
        "jane@okaxis",
        "9876543210",
        "4111111111111111",
        "203.0.113.9",
        "GB82WEST12345698765432",
        "AAPPV8261K",
    ];

    it.each(values)("hides %s after any separator", (value) => {
        const [name] = value.split(/@|%40/);
        for (const separator of separators) {
            const text = `http://example.com:8080${separator}${value}`;
            expect(
                redactText({ text, phoneCountries: ["IN"] }).text,
            ).not.toContain(name);
        }
    });

    it("names an address after a port in a CSV line", () => {
        expect(redactText("http://localhost:3000,jane@example.org").text).toBe(
            "http://localhost:3000,[EMAIL_1]",
        );
    });
});
