import { describe, expect, it } from "vitest";
import { escapeGlob } from "../escape-glob/escape-glob.js";
import { matchesGlob } from "../matches-glob/matches-glob.js";
import { splitGlob } from "./split-glob.js";

describe("splitGlob", () => {
    it.each([
        ["src/pages/*.{ts,tsx}", "src/pages", "*.{ts,tsx}"],
        ["src/ab*.ts", "src", "ab*.ts"],
        ["src/{a,b/c}/d.ts", "src", "{a,b/c}/d.ts"],
        ["src/page-{1..3}.ts", "src", "page-{1..3}.ts"],
        ["src/@(a|b)/c", "src", "@(a|b)/c"],
        ["src/[ab]/c", "src", "[ab]/c"],
        ["src/a?/c", "src", "a?/c"],
        ["**/*.ts", "", "**/*.ts"],
        ["*.ts", "", "*.ts"],
        ["./src/**", "src", "**"],
        ["../shared/**", "../shared", "**"],
        ["/*.ts", "/", "*.ts"],
        ["/var/log/*.log", "/var/log", "*.log"],
        ["C:/code/*.ts", "C:/code", "*.ts"],
        ["!src/**", "", "!src/**"],
        [String.raw`src\/*.ts`, "src", "*.ts"],
        [String.raw`src\\/*.ts`, "src\\", "*.ts"],
        [String.raw`\/*.ts`, "/", "*.ts"],
        [".//src/*.ts", "/src", "*.ts"],
    ])("splits %j", (pattern, base, glob) => {
        expect(splitGlob(pattern)).toEqual({ base, glob });
    });

    it.each([
        ["src/index.ts", "src/index.ts"],
        ["", ""],
        ["src/{a}/b", "src/{a}/b"],
        ["src/[a/b", "src/[a/b"],
        ["src/a(b)/c", "src/a(b)/c"],
        [String.raw`src/\*.ts`, "src/*.ts"],
    ])("reads %j as one path", (pattern, base) => {
        expect(splitGlob(pattern)).toEqual({ base, glob: undefined });
    });

    it("removes the escapes of the base", () => {
        expect(splitGlob(`${escapeGlob("app/(shop)/[id]")}/*.ts`)).toEqual({
            base: "app/(shop)/[id]",
            glob: "*.ts",
        });
    });

    it("splits so that the rest matches inside the folder", () => {
        const pattern = "src/pages/**/*.{ts,tsx}";
        const { base, glob } = splitGlob(pattern);

        for (const path of [
            "src/pages/a.ts",
            "src/pages/b/c.tsx",
            "src/a.ts",
        ]) {
            expect(matchesGlob({ path, pattern })).toBe(
                path.startsWith(`${base}/`) &&
                    matchesGlob({
                        path: path.slice(base.length + 1),
                        pattern: glob!,
                    }),
            );
        }
    });

    it("splits before braces that nest too deep to read", () => {
        const deep = `${"{a,".repeat(70)}b${"}".repeat(70)}`;

        expect(splitGlob(`src/${deep}`)).toEqual({ base: "src", glob: deep });
    });

    it.each([
        ["src/!keep*.ts", "src", "\\!keep*.ts"],
        ["./!*.md", "", "\\!*.md"],
        ["src/!(a|b).ts", "src", "!(a|b).ts"],
    ])("keeps the meaning of the ! in %s", (pattern, base, glob) => {
        expect(splitGlob(pattern)).toEqual({ base, glob });
        expect(matchesGlob({ path: "other.ts", pattern: glob })).toBe(
            matchesGlob({ path: `${base || "."}/other.ts`, pattern }),
        );
    });
});
