import { describe, expect, it } from "vitest";
import { getCreditCardBrand } from "./get-credit-card-brand.js";

describe("getCreditCardBrand", () => {
    it("names a brand once the prefix is unique", () => {
        expect(getCreditCardBrand("42")).toBe("visa");
        expect(getCreditCardBrand("4242 4242 4242 4242")).toBe("visa");
        expect(getCreditCardBrand("51")).toBe("mastercard");
        expect(getCreditCardBrand("2221")).toBe("mastercard");
        expect(getCreditCardBrand("34")).toBe("american-express");
        expect(getCreditCardBrand("37")).toBe("american-express");
        expect(getCreditCardBrand("6011")).toBe("discover");
        expect(getCreditCardBrand("644")).toBe("discover");
        expect(getCreditCardBrand("36")).toBe("diners-club");
        expect(getCreditCardBrand("3528")).toBe("jcb");
        expect(getCreditCardBrand("6210")).toBe("unionpay");
        expect(getCreditCardBrand("5018")).toBe("maestro");
        expect(getCreditCardBrand("81")).toBe("rupay");
        expect(getCreditCardBrand("2200")).toBe("mir");
        expect(getCreditCardBrand("401178")).toBe("elo");
        expect(getCreditCardBrand("606282")).toBe("hipercard");
        expect(getCreditCardBrand("9")).toBe("troy");
        expect(getCreditCardBrand("9792")).toBe("troy");
    });

    it("returns undefined while more than one brand is still possible", () => {
        expect(getCreditCardBrand("4")).toBeUndefined();
        expect(getCreditCardBrand("5")).toBeUndefined();
        expect(getCreditCardBrand("6")).toBeUndefined();
        expect(getCreditCardBrand("65")).toBeUndefined();
        expect(getCreditCardBrand("60")).toBeUndefined();
        expect(getCreditCardBrand("62")).toBeUndefined();
        expect(getCreditCardBrand("2")).toBeUndefined();
        expect(getCreditCardBrand("3")).toBeUndefined();
        expect(getCreditCardBrand("")).toBeUndefined();
        expect(getCreditCardBrand("4242a")).toBeUndefined();
    });
});
