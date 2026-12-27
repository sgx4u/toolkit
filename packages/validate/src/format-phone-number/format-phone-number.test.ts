import { describe, expect, it } from "vitest";
import { formatPhoneNumber } from "./format-phone-number.js";

describe("formatPhoneNumber", () => {
    it.each([
        [
            "US",
            "2015550123",
            "+12015550123",
            "+1 201 555 0123",
            "(201) 555-0123",
        ],
        [
            "GB",
            "07400 123456",
            "+447400123456",
            "+44 7400 123456",
            "07400 123456",
        ],
        [
            "GB",
            "02079460958",
            "+442079460958",
            "+44 20 7946 0958",
            "020 7946 0958",
        ],
        [
            "IN",
            "8123456789",
            "+918123456789",
            "+91 81234 56789",
            "081234 56789",
        ],
        [
            "RU",
            "4951234567",
            "+74951234567",
            "+7 495 123 45 67",
            "8 (495) 123-45-67",
        ],
        [
            "BR",
            "11961234567",
            "+5511961234567",
            "+55 11 96123 4567",
            "(11) 96123-4567",
        ],
        [
            "AR",
            "011 15-2345-6789",
            "+5491123456789",
            "+54 9 11 2345 6789",
            "011 15-2345-6789",
        ],
        [
            "IT",
            "0612345678",
            "+390612345678",
            "+39 06 1234 5678",
            "06 1234 5678",
        ],
        [
            "CA",
            "+44 20 7946 0958",
            "+442079460958",
            "+44 20 7946 0958",
            "020 7946 0958",
        ],
        [
            "JM",
            "876 555 0123",
            "+18765550123",
            "+1 876 555 0123",
            "(876) 555-0123",
        ],
    ])(
        "writes the %s number %s",
        (country, text, e164, international, national) => {
            expect(formatPhoneNumber({ text, country, format: "e164" })).toBe(
                e164,
            );
            expect(
                formatPhoneNumber({ text, country, format: "international" }),
            ).toBe(international);
            expect(
                formatPhoneNumber({ text, country, format: "national" }),
            ).toBe(national);

            for (const written of [e164, international]) {
                expect(
                    formatPhoneNumber({ text: written, format: "e164" }),
                ).toBe(e164);
            }
        },
    );

    it("writes a number that belongs to no country", () => {
        const text = "+883 330 1800 7401";

        expect(formatPhoneNumber({ text, format: "international" })).toBe(
            "+883 330 180 07401",
        );
        expect(formatPhoneNumber({ text, format: "national" })).toBe(
            "330 180 07401",
        );
    });

    it.each([
        { text: "2015550123" },
        { text: "2015550123", country: "ZZ" },
        { text: "123", country: "US" },
        { text: "", country: "US" },
        { text: "+1 201 555 0123 ext. 4" },
    ])("gives undefined for %o", (input) => {
        for (const format of ["e164", "international", "national"] as const) {
            expect(formatPhoneNumber({ ...input, format })).toBeUndefined();
        }
    });
});
