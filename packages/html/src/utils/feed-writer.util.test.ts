import { describe, expect, it } from "vitest";
import { writeAddress } from "./feed-writer.util.js";

describe("writeAddress", () => {
    it.each([
        ["https://a.com/My Episode.mp3", "https://a.com/My%20Episode.mp3"],
        [
            "https://a.com/a  b?q=c d#e f",
            "https://a.com/a%20%20b?q=c%20d#e%20f",
        ],
        ["https://a.com/a\r\nb\tc", "https://a.com/a%0D%0Ab%09c"],
        ["https://a.com/a\u0000b\u007F", "https://a.com/a%00b%7F"],
        ["https://a.com/a\u00A0b\u3000c", "https://a.com/a%C2%A0b%E3%80%80c"],
        ["https://a.com/a b \n", "https://a.com/a%20b"],
        ["https://a.com ", "https://a.com"],
    ])("encodes the spaces and controls of %j", (address, expected) => {
        expect(writeAddress("formatRssFeed", "url", address)).toBe(expected);
    });

    it.each([
        "https://a.com/a%20b",
        "https://a.com/100%",
        "HTTPS://A.com/é/[x]?q={y}|z&w='v'",
    ])("keeps %j as it is", (address) => {
        expect(writeAddress("formatRssFeed", "url", address)).toBe(address);
    });

    it.each(["https://a b.com/", "https://a\n.com/", " https://a.com/", " "])(
        "throws for %j",
        (address) => {
            expect(() => writeAddress("formatRssFeed", "url", address)).toThrow(
                new RangeError(
                    `formatRssFeed: url must be an absolute http or https URL, received ${JSON.stringify(address)}`,
                ),
            );
        },
    );
});
