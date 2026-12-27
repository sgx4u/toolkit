import { describe, expect, it } from "vitest";
import { matchesListedDomain, readEmailDomain } from "./email-domain.util.js";

describe("readEmailDomain", () => {
    it("returns the lowercase domain of an accepted address", () => {
        expect(readEmailDomain("User@Example.COM")).toBe("example.com");
        expect(readEmailDomain("not-an-email")).toBeUndefined();
    });
});

describe("matchesListedDomain", () => {
    it("matches a listed domain and a subdomain of one", () => {
        const listed = new Set(["example.com"]);
        expect(matchesListedDomain("example.com", listed)).toBe(true);
        expect(matchesListedDomain("foo.example.com", listed)).toBe(true);
        expect(matchesListedDomain("example.com.evil.test", listed)).toBe(
            false,
        );
        expect(matchesListedDomain("other.com", listed)).toBe(false);
    });

    it("finds the listed parent of a very long domain", () => {
        const listed = new Set(["example.com"]);
        const labels = "a.".repeat(500);

        expect(matchesListedDomain(`${labels}example.com`, listed)).toBe(true);
        expect(matchesListedDomain(`${labels}other.com`, listed)).toBe(false);
        expect(matchesListedDomain(`${"a".repeat(300)}.com`, listed)).toBe(
            false,
        );
        expect(matchesListedDomain("a".repeat(300), listed)).toBe(false);
    });
});
