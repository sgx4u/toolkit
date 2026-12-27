import { describe, expect, it } from "vitest";
import { parseEmailAddresses } from "../parse-email-addresses/parse-email-addresses.js";
import { formatEmailAddress } from "./format-email-address.js";

const address = "hi@acme.com";

describe("formatEmailAddress", () => {
    it.each([
        ["Jane Doe", "Jane Doe <hi@acme.com>"],
        ["Mary O'Brien-Smith", "Mary O'Brien-Smith <hi@acme.com>"],
        ["Zoë 山田", "Zoë 山田 <hi@acme.com>"],
        ["Acme, Inc.", '"Acme, Inc." <hi@acme.com>'],
        ['Sam "The Man" Lee', '"Sam \\"The Man\\" Lee" <hi@acme.com>'],
        ["back\\slash", '"back\\\\slash" <hi@acme.com>'],
        ["sales@acme.com", '"sales@acme.com" <hi@acme.com>'],
        ["Team (EU)", '"Team (EU)" <hi@acme.com>'],
        ["=?utf-8?q?Bank?=", '"=?utf-8?q?Bank?=" <hi@acme.com>'],
        ["Jo =?UTF-8?B?QmFuaw==?=", '"Jo =?UTF-8?B?QmFuaw==?=" <hi@acme.com>'],
        ["Is 2=?", "Is 2=? <hi@acme.com>"],
        ["  Jane \t Doe  ", "Jane Doe <hi@acme.com>"],
        ["", address],
        [" \r\n ", address],
    ])("writes the name %j", (name, expected) => {
        expect(formatEmailAddress({ name, address })).toBe(expected);
    });

    it("does not let a name add a header", () => {
        const result = formatEmailAddress({
            name: "Eve\r\nBcc: all@acme.com\u0000\u2028x",
            address,
        });

        expect(result).toBe('"Eve Bcc: all@acme.com x" <hi@acme.com>');
    });

    it("gives the address alone without a name", () => {
        expect(formatEmailAddress({ address })).toBe(address);
    });

    it.each([
        "",
        "jane",
        "a@b.co\r\nBcc: c@d.co",
        "<a@b.co>",
        "a@b.co, c@d.co",
    ])("gives undefined for the address %j", (bad) => {
        expect(
            formatEmailAddress({ name: "Jane", address: bad }),
        ).toBeUndefined();
    });

    it.each(["Jane Doe", "Acme, Inc.", 'A "B" \\C', "<x>; y: z", "'a' or 'b'"])(
        "is read back by parseEmailAddresses with the name %j",
        (name) => {
            const text = formatEmailAddress({ name, address })!;

            expect(parseEmailAddresses(text)).toEqual({
                addresses: [{ name, address }],
                invalid: [],
            });
        },
    );
});
