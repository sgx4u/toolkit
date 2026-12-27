import { describe, expect, it } from "vitest";
import { parseVcards } from "../parse-vcards/parse-vcards.js";
import type { VcardType } from "../types/vcard.type.js";
import { formatVcards } from "./format-vcards.js";

const full: VcardType = {
    name: "Dr. Ada Lovelace",
    nameParts: {
        prefix: "Dr.",
        given: "Ada",
        middle: "King",
        family: "Lovelace",
        suffix: "PhD",
    },
    nickname: "Countess",
    organization: "Engines; Ltd, UK",
    department: "R\\D",
    title: "Analyst",
    phones: [
        { value: "+44 20 7946 0958", types: ["cell"], isPreferred: true },
        { value: "123" },
    ],
    emails: [{ value: "ada@example.com", types: ["work", "home"] }],
    addresses: [
        {
            postOfficeBox: "1",
            unit: "2",
            street: "3 High St\nBack door",
            city: "London",
            region: "Greater London",
            postalCode: "SW1",
            country: "UK",
            types: ["home"],
            isPreferred: true,
        },
    ],
    urls: ["https://example.com/?a=1,2;b=\\3"],
    birthday: "1815-12-10",
    photo: `data:image/png;base64,${"AbC+/9".repeat(60)}==`,
    categories: ["Friends, old", "Work"],
    note: `Grüße 👩‍🔬 ${"é".repeat(120)}`,
    id: "42",
};

describe("formatVcards", () => {
    it("writes a card that reads back the same", () => {
        const contacts: VcardType[] = [
            full,
            { name: "Bob", birthday: "--02-29", photo: "https://a.example/b" },
            { name: "Acme", organization: "Acme" },
            { name: "Eve", photo: "https://a.example/b;\\c,d" },
        ];

        expect(parseVcards(formatVcards(contacts))).toEqual(contacts);
    });

    it("writes version 3.0 with a name in parts", () => {
        expect(formatVcards([{ name: "Ada, L" }])).toBe(
            "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ada\\, L\r\nN:;Ada\\, L;;;\r\nEND:VCARD\r\n",
        );
        expect(formatVcards([])).toBe("");
    });

    it("folds lines at 75 bytes and never inside a character", () => {
        const lines = formatVcards([full]).split("\r\n");
        const sizes = lines.map(
            (line) => new TextEncoder().encode(line).length,
        );

        expect(Math.max(...sizes)).toBe(75);
        expect(lines.join("")).not.toContain("\uFFFD");
        expect(formatVcards([{ name: "é".repeat(40) }])).toContain("\r\n é");
    });

    it("leaves out what is empty or of another form", () => {
        const text = formatVcards([
            {
                name: "A",
                nickname: "",
                department: "Sales",
                phones: [{ value: "" }, { value: "1", types: ["a:b", ";"] }],
                urls: [""],
                addresses: [{}, { street: "", city: "", types: ["home"] }],
                categories: [""],
                birthday: "10 Dec",
                photo: "javascript:alert(1)",
            },
        ]);

        expect(text.split("\r\n").slice(4, -2)).toEqual([
            "ORG:;Sales",
            "TEL;TYPE=ab:1",
        ]);
    });

    it("writes only the categories that hold text", () => {
        expect(formatVcards([{ name: "A", categories: ["", "a"] }])).toContain(
            "\r\nCATEGORIES:a\r\n",
        );
    });

    it("cannot be broken out of with a line break", () => {
        const text = formatVcards([
            {
                name: "A\r\nTEL:1",
                emails: [{ value: "a\nTEL:2", types: ["x\nTEL:3"] }],
            },
        ]);

        expect(parseVcards(text)).toEqual([
            {
                name: "A\nTEL:1",
                emails: [{ value: "a\nTEL:2", types: ["xtel3"] }],
            },
        ]);
    });

    it("writes the commas and semicolons of a web address as they are", () => {
        const url = "https://example.com/map;v=1?at=1,2";
        const text = formatVcards([{ name: "Ada", urls: [url] }]);

        expect(text).toContain(`URL:${url}`);
        expect(parseVcards(text)[0]!.urls).toEqual([url]);
    });
});
