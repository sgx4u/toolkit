import { describe, expect, it } from "vitest";
import { matchesGlob } from "../matches-glob/matches-glob.js";
import { escapeGlob } from "./escape-glob.js";

describe("escapeGlob", () => {
    it("puts a backslash in front of every glob character", () => {
        expect(escapeGlob("app/[id]")).toBe("app/\\[id\\]");
        expect(escapeGlob("*?{}()|,\\")).toBe("\\*\\?\\{\\}\\(\\)\\|\\,\\\\");
        expect(escapeGlob("!draft!.md")).toBe("\\!draft!.md");
        expect(escapeGlob("src/a.ts")).toBe("src/a.ts");
        expect(escapeGlob("")).toBe("");
    });

    it.each([
        "",
        "app/[id]/page.tsx",
        "app/[...slug]",
        "app/(shop)/@modal",
        "a*b?c{d,e}",
        "{1..5}",
        "!important",
        "./!notes",
        "@(a|b)+(c)!(d)",
        "[[:digit:]]",
        "C:\\temp\\[x]",
        ".env",
        "a|b,c",
    ])("makes %j match itself and nothing near it", (text) => {
        const pattern = escapeGlob(text);
        expect(matchesGlob({ path: text, pattern })).toBe(true);
        expect(matchesGlob({ path: `${text}x`, pattern })).toBe(false);
    });

    it("joins a real folder to a pattern", () => {
        const pattern = `${escapeGlob("app/[id]")}/**/*.tsx`;
        expect(matchesGlob({ path: "app/[id]/page.tsx", pattern })).toBe(true);
        expect(matchesGlob({ path: "app/i/page.tsx", pattern })).toBe(false);
    });

    it("stays literal inside braces", () => {
        const pattern = `{${escapeGlob("a,b")},c}`;
        expect(matchesGlob({ path: "a,b", pattern })).toBe(true);
        expect(matchesGlob({ path: "a", pattern })).toBe(false);
    });
});
