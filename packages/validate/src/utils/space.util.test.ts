import { describe, expect, it } from "vitest";
import { isCreditCard } from "../is-credit-card/is-credit-card.js";
import { isIban } from "../is-iban/is-iban.js";
import { isIsbn } from "../is-isbn/is-isbn.js";
import { isIsin } from "../is-isin/is-isin.js";
import { isIssn } from "../is-issn/is-issn.js";
import { isTaxId } from "../is-tax-id/is-tax-id.js";
import { isTrackingNumber } from "../is-tracking-number/is-tracking-number.js";
import { isVat } from "../is-vat/is-vat.js";
import { stripSpaces, stripSpacesAndHyphens } from "./space.util.js";

describe("typed numbers", () => {
    it.each(["\u00a0", "\u202f"])(
        "lets pasted numbers keep %j between groups",
        (space) => {
            const typed = (text: string) => text.replaceAll(" ", space);

            expect(isIban(typed("GB82 WEST 1234 5698 7654 32"))).toBe(true);
            expect(isVat(typed("DE 136 695 976"))).toBe(true);
            expect(
                isTaxId({ text: typed("36 574 261 809"), country: "DE" }),
            ).toBe(true);
            expect(isCreditCard(typed("4242 4242 4242 4242"))).toBe(true);
            expect(isIsbn(typed("978 0 306 40615 7"))).toBe(true);
            expect(isIsin(typed("US 037833100 5"))).toBe(true);
            expect(isIssn(typed("0378 5955"))).toBe(true);
            expect(isTrackingNumber(typed("1Z 999 AA1 01 2345 6784"))).toBe(
                true,
            );
        },
    );
});

describe("stripSpaces", () => {
    it("removes the spaces of a typed number and nothing else", () => {
        expect(stripSpaces("GB\u00a082 W\u202fEST")).toBe("GB82WEST");
        expect(stripSpaces("1-2\t3")).toBe("1-2\t3");
        expect(stripSpaces("")).toBe("");
    });
});

describe("stripSpacesAndHyphens", () => {
    it("removes the spaces and hyphens of a typed number", () => {
        expect(stripSpacesAndHyphens("0-306 40615\u00a0-2")).toBe("0306406152");
        expect(stripSpacesAndHyphens("1\u20132.3")).toBe("1\u20132.3");
    });
});
