import { describe, expect, it } from "vitest";
import { findDisplayName } from "./display-name.util.js";

const read = (locale: string | undefined, code = "DE") =>
    findDisplayName({ functionName: "f", type: "region", code, locale });

describe("findDisplayName", () => {
    it("reads the name in a locale", () => {
        expect(read("fr")).toBe("Allemagne");
    });

    it("has no name without a locale or for an unsupported one", () => {
        expect(read(undefined)).toBeUndefined();
        expect(read("zz")).toBeUndefined();
    });

    it("has no name for a language Intl reads as another", () => {
        for (const code of ["tl", "tw"]) {
            expect(
                findDisplayName({
                    functionName: "f",
                    type: "language",
                    code,
                    locale: "en",
                }),
            ).toBeUndefined();
        }
    });

    it("rejects a malformed locale", () => {
        expect(() => read("not a locale")).toThrow(
            'f: locale must be a BCP 47 language tag, received "not a locale"',
        );
    });
});
