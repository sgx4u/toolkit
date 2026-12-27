import { describe, expect, it } from "vitest";
import { parseEmailAddresses } from "./parse-email-addresses.js";

const jane = { name: "Jane Doe", address: "jane@x.com" };
const bob = { address: "bob@y.org" };

describe("parseEmailAddresses", () => {
    it.each([
        "Jane Doe <jane@x.com>, bob@y.org",
        "Jane Doe <jane@x.com>; bob@y.org;",
        "Jane Doe <jane@x.com>\r\nbob@y.org\r\n",
        "Jane Doe <jane@x.com>\n\n  bob@y.org",
        " ,, Jane Doe<jane@x.com> ;; <bob@y.org> ",
        "To: Jane Doe <jane@x.com>, <mailto:bob@y.org>",
        '"Jane Doe" <jane@x.com>, mailto:bob@y.org',
        "'Jane Doe' <jane@x.com>, 'bob@y.org' <bob@y.org>",
        "jane@x.com (Jane Doe), bob@y.org <bob@y.org>",
        "Jane Doe (Sales (EU)) <jane@x.com>, bob@y.org",
        "Jane\r\n Doe\r\n <jane@x.com>,\r\n bob@y.org",
        '"Jane Doe"\n<jane@x.com>\nbob@y.org',
    ])("reads %j", (text) => {
        expect(parseEmailAddresses(text)).toEqual({
            addresses: [jane, bob],
            invalid: [],
        });
    });

    it.each([
        ['"Doe, Jane; (x)" <jane@x.com>', "Doe, Jane; (x)"],
        ['"Jane \\"JD\\" Doe" <jane@x.com>', 'Jane "JD" Doe'],
        ["Doe, Jane <jane@x.com>", "Doe, Jane"],
        ["山田 太郎 <jane@x.com>", "山田 太郎"],
    ])("reads the name of %j", (text, name) => {
        expect(parseEmailAddresses(text).addresses).toEqual([
            { name, address: "jane@x.com" },
        ]);
    });

    it("reads an Outlook paste with unquoted commas in names", () => {
        expect(
            parseEmailAddresses(
                "Doe, Jane <jane@x.com>; Roe, Rick <rick@x.com>",
            ),
        ).toEqual({
            addresses: [
                { name: "Doe, Jane", address: "jane@x.com" },
                { name: "Roe, Rick", address: "rick@x.com" },
            ],
            invalid: [],
        });
    });

    it("puts the group name on the addresses of a group", () => {
        expect(
            parseEmailAddresses(
                "undisclosed-recipients:;, Team: jane@x.com, Bob <bob@y.org>; c@d.co",
            ),
        ).toEqual({
            addresses: [
                { address: "jane@x.com", group: "Team" },
                { name: "Bob", address: "bob@y.org", group: "Team" },
                { address: "c@d.co" },
            ],
            invalid: [],
        });
    });

    it.each([
        ["nope, bob@y.org", ["nope"]],
        ["Jane [mailto:jane@x.com], bob@y.org", ["Jane [mailto:jane@x.com]"]],
        ["bob@y.org, nope", ["nope"]],
        ["bob@y.org; Jane Doe; x@localhost", ["Jane Doe", "x@localhost"]],
        ["nope,\nbob@y.org", ["nope"]],
        ["nope\nbob@y.org", ["nope"]],
        ["one, two, bob@y.org", ["one", "two"]],
        ["Jane <jane>, bob@y.org", ["Jane <jane>"]],
        ["Doe, Jane <jane>, bob@y.org", ["Doe, Jane <jane>"]],
        ["nope, <jane>, bob@y.org", ["nope", "<jane>"]],
        ["Jane <>, bob@y.org", ["Jane <>"]],
        ["<a@b.co> <c@d.co>, bob@y.org", ["<a@b.co> <c@d.co>"]],
        ["<a@b.co> junk, bob@y.org", ["<a@b.co> junk"]],
        ["a@b.co c@d.co, bob@y.org", ["a@b.co c@d.co"]],
        ["<jane@x.com, bob@y.org", ["<jane@x.com"]],
        ['"Jane <jane@x, bob@y.org', ['"Jane <jane@x']],
        ["(jane@x, bob@y.org", ["(jane@x"]],
    ])("reports what %j holds that is not an address", (text, invalid) => {
        expect(parseEmailAddresses(text)).toEqual({
            addresses: [bob],
            invalid,
        });
    });

    it("does not join an address to the line that starts with `<`", () => {
        expect(parseEmailAddresses("bob@y.org\n<jane@x.com>")).toEqual({
            addresses: [bob, { address: "jane@x.com" }],
            invalid: [],
        });
    });

    it("reads an address that repeats as a `mailto:` link in its brackets", () => {
        expect(
            parseEmailAddresses(
                "Bob <bob@y.org<mailto:bob@y.org>>; <Jane@X.com<mailto:jane@x.com>>",
            ),
        ).toEqual({
            addresses: [
                { name: "Bob", address: "bob@y.org" },
                { address: "Jane@X.com" },
            ],
            invalid: [],
        });
    });

    it("refuses brackets whose `mailto:` link names another address", () => {
        const text = "Bob <bob@y.org<mailto:jane@x.com>>";

        expect(parseEmailAddresses(text)).toEqual({
            addresses: [],
            invalid: [text],
        });
    });

    it("reads a surname only when the next line is indented", () => {
        const named = { name: "Bob", address: "bob@y.org" };

        expect(parseEmailAddresses("alice,\nBob <bob@y.org>")).toEqual({
            addresses: [named],
            invalid: ["alice"],
        });
        expect(parseEmailAddresses("alice,\r\n\r\n Bob <bob@y.org>")).toEqual({
            addresses: [named],
            invalid: ["alice"],
        });
        expect(parseEmailAddresses("Doe,\r\n Jane <jane@x.com>")).toEqual({
            addresses: [{ name: "Doe, Jane", address: "jane@x.com" }],
            invalid: [],
        });
    });

    it.each([
        [
            '"Jane Doe <jane@x.com>, "Bob Roe" <bob@y.org>, "Al Po" <al@z.co>',
            ["jane@x.com", "bob@y.org", "al@z.co"],
        ],
        [
            '12" Records <sales@r.co>, info@r.co, "R, Inc" <r@r.co>',
            ["sales@r.co", "info@r.co", "r@r.co"],
        ],
        [
            '12" vinyl <a@r.co>\nb@r.co\nJoe 7" <c@r.co>',
            ["a@r.co", "b@r.co", "c@r.co"],
        ],
    ])("keeps every recipient of %j", (text, addresses) => {
        const result = parseEmailAddresses(text);

        expect(result.addresses.map((found) => found.address)).toEqual(
            addresses,
        );
        expect(result.invalid).toEqual([]);
    });

    it.each([
        ['john, "Jane Doe" <jane@x.com>', "Jane Doe", ["john"]],
        ['nope, "Doe, Jane" <jane@x.com>', "Doe, Jane", ["nope"]],
        ["nope,, Jane <jane@x.com>", "Jane", ["nope"]],
        ["(jane@y.org), Jane <jane@x.com>", "Jane", ["(jane@y.org)"]],
    ])("does not hide the first entry of %j", (text, name, invalid) => {
        expect(parseEmailAddresses(text)).toEqual({
            addresses: [{ name, address: "jane@x.com" }],
            invalid,
        });
    });

    it.each([
        ['"Jane Doe"\u00a0<jane@x.com>', "Jane Doe"],
        ['"Acme; Inc"\u00a0<jane@x.com>', "Acme; Inc"],
        ['"Jane Doe"\n\u00a0<jane@x.com>', "Jane Doe"],
        ['"Jane\n\u00a0Doe" <jane@x.com>', "Jane Doe"],
        ["Doe,\n\u00a0Jane <jane@x.com>", "Doe, Jane"],
    ])("treats a no-break space as a space in %j", (text, name) => {
        expect(parseEmailAddresses(text)).toEqual({
            addresses: [{ name, address: "jane@x.com" }],
            invalid: [],
        });
    });

    it("removes the escapes of a name in a comment", () => {
        expect(
            parseEmailAddresses("jane@x.com (Jane \\(JD\\) Doe)").addresses,
        ).toEqual([{ name: "Jane (JD) Doe", address: "jane@x.com" }]);
    });

    it("keeps later comments after an unclosed `(`", () => {
        expect(
            parseEmailAddresses(
                "Bob (sales <bob@y.org>, jane@x.com (Jane Doe)",
            ),
        ).toEqual({
            addresses: [{ name: "Bob (sales", address: "bob@y.org" }, jane],
            invalid: [],
        });
    });

    it("does not let a comment cross a line that is not indented", () => {
        const result = parseEmailAddresses(
            "a@x.co (on leave\nbob@y.org\r\nal@z.co, back soon)",
        );

        expect(result.addresses).toEqual([bob, { address: "al@z.co" }]);
        expect(result.invalid).toEqual(["a@x.co (on leave", "back soon)"]);
    });

    it("reads a comment that goes on in an indented line", () => {
        expect(
            parseEmailAddresses("jane@x.com (Jane\r\n Doe)").addresses,
        ).toEqual([jane]);
    });

    it("ends a group without `;` at the next `Label:` line", () => {
        expect(
            parseEmailAddresses(
                "Team A: a@x.co\nTeam B: b@x.co,\r\n  Team C: c@x.co",
            ),
        ).toEqual({
            addresses: [
                { address: "a@x.co", group: "Team A" },
                { address: "b@x.co", group: "Team B" },
                { address: "c@x.co", group: "Team C" },
            ],
            invalid: [],
        });
        expect(
            parseEmailAddresses(
                "To: Team: a@x.co\nmailto:b@x.co\nCc: c@x.co",
            ).addresses.map(({ group }) => group),
        ).toEqual(["Team", "Team", undefined]);
        expect(
            parseEmailAddresses("Team: a@x.co, Other: b@x.co").invalid,
        ).toEqual(["Other: b@x.co"]);
    });

    it.each([
        "a@x.com <b@x.com>",
        "a@x.com Bob <b@x.com>",
        'a@x.com "Bob" <b@x.com>',
    ])("refuses %j, which lacks a comma", (text) => {
        expect(parseEmailAddresses(text)).toEqual({
            addresses: [],
            invalid: [text],
        });
    });

    const forms = [
        (address: string) => address,
        (address: string) => `<${address}>`,
        (address: string) => `Jane Doe <${address}>`,
        (address: string) => `"Doe, Jane" <${address}>`,
        (address: string) => `"Jane Doe" <${address}>`,
        (address: string) => `${address} (Jane Doe)`,
    ];
    let seed = 1;

    /** A repeatable whole number from 0 to `limit - 1`. */
    function random(limit: number): number {
        seed = (seed * 48_271) % 2_147_483_647;

        return seed % limit;
    }

    /** Two to five addresses, and the text of each in one of the forms. */
    function makeEntries(): { addresses: string[]; entries: string[] } {
        const addresses = Array.from(
            { length: 2 + random(4) },
            (_, index) => `p${index}@x.co`,
        );

        return {
            addresses,
            entries: addresses.map((address) =>
                forms[random(forms.length)]!(address),
            ),
        };
    }

    /** `text` with a mark put at a place that is not inside an address. */
    function addMark(text: string, marks: string[]): string {
        const places = [...Array(text.length + 1).keys()].filter(
            (place) =>
                !/[\w@.]/.test(text[place - 1] ?? "") ||
                !/[\w@.]/.test(text[place] ?? ""),
        );
        const place = places[random(places.length)]!;

        return (
            text.slice(0, place) +
            marks[random(marks.length)]! +
            text.slice(place)
        );
    }

    /** The addresses that are in neither list of the result for `text`. */
    function findLost(text: string, addresses: string[]): string[] {
        const result = parseEmailAddresses(text);

        return addresses.filter(
            (address) =>
                !result.addresses.some((found) => found.address === address) &&
                !result.invalid.some((entry) => entry.includes(address)),
        );
    }

    /** `text` with some of its spaces as no-break spaces. */
    function addNoBreakSpaces(text: string): string {
        return text.replace(/ /g, () => (random(2) === 0 ? "\u00a0" : " "));
    }

    it("keeps every typed address when one mark is missing or extra", () => {
        const marks = ['"', ",", "<", ">", "(", ")", "[", "]", "\u00a0"];

        for (let round = 0; round < 20_000; round += 1) {
            const { addresses, entries } = makeEntries();
            const list = addNoBreakSpaces(
                entries.join([", ", "; ", "\n", ","][random(4)]!),
            );
            const removable = [...list.matchAll(/["<>(),]/g)];
            const removed = removable[random(removable.length)];
            const text =
                random(2) === 0 && removed !== undefined
                    ? list.slice(0, removed.index) +
                      list.slice(removed.index + 1)
                    : addMark(list, marks);

            expect({ text, lost: findLost(text, addresses) }).toEqual({
                text,
                lost: [],
            });
        }
    });

    it("keeps every typed address when lines hold stray brackets", () => {
        const marks = ["(", ")", "<", ">", "[", "]"];

        for (let round = 0; round < 20_000; round += 1) {
            const { addresses, entries } = makeEntries();
            const text = entries
                .map((entry) =>
                    random(3) === 0
                        ? entry
                        : addMark(addNoBreakSpaces(entry), marks),
                )
                .join(["\n", ",\r\n", ";\n"][random(3)]!);

            expect({ text, lost: findLost(text, addresses) }).toEqual({
                text,
                lost: [],
            });
        }
    });

    it.each(["", "   ", ",;\n"])("gives nothing for %j", (text) => {
        expect(parseEmailAddresses(text)).toEqual({
            addresses: [],
            invalid: [],
        });
    });

    it("keeps repeated addresses", () => {
        expect(parseEmailAddresses("bob@y.org, bob@y.org").addresses).toEqual([
            bob,
            bob,
        ]);
    });

    it("reads an unquoted `:` in a name as the end of a group name", () => {
        expect(parseEmailAddresses("Jane :) <j@x.com>").addresses).toEqual([
            { name: ")", address: "j@x.com", group: "Jane" },
        ]);
        expect(parseEmailAddresses('"Jane :)" <j@x.com>').addresses).toEqual([
            { name: "Jane :)", address: "j@x.com" },
        ]);
    });
});
