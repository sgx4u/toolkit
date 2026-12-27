import { describe, expect, it } from "vitest";
import { removeAccents } from "./remove-accents.util.js";

describe("removeAccents", () => {
    it("drops accents that are part of a letter and those of their own", () => {
        expect(removeAccents("Côte São")).toBe("Cote Sao");
        expect(removeAccents("Co\u0302te Sa\u0303o")).toBe("Cote Sao");
    });

    it("reads full-width letters as plain ones", () => {
        expect(removeAccents("ＵＰ")).toBe("UP");
    });
});
