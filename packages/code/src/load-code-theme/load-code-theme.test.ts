import { describe, expect, it } from "vitest";
import { loadCodeTheme } from "./load-code-theme.js";
import type { CodeThemeNameType } from "./load-code-theme.type.js";

const names: CodeThemeNameType[] = [
    "contrast",
    "dark",
    "forest",
    "frost",
    "light",
    "midnight",
    "paper",
    "rose",
    "sage",
    "sunset",
];
const kinds =
    "comment string regex number constant keyword operator function type property variable tag attribute annotation meta inserted deleted".split(
        " ",
    );

describe.each(names)("the theme %s", (name) => {
    it("colours the block and every kind of piece", async () => {
        const css = await loadCodeTheme({ theme: name });

        expect(css).toMatch(/^\.code-block\{background:#[\da-f]{6};color:/);
        for (const kind of kinds) {
            expect(css).toMatch(
                new RegExp(`\\.code-block \\.code-${kind}\\b[^{}]*\\{color:#`),
            );
        }
    });

    it("has a readable contrast in every colour", async () => {
        const css = await loadCodeTheme({ theme: name });
        const [background = "", ...colours] = css.match(/#[\da-f]{6}/g) ?? [];

        expect(colours).toHaveLength(14);
        for (const colour of colours) {
            expect(
                getContrast(background, colour),
                `${colour} on ${background}`,
            ).toBeGreaterThanOrEqual(name === "contrast" ? 7 : 4.5);
        }
    });

    it("gives what stands side by side a colour of its own", async () => {
        const css = await loadCodeTheme({ theme: name });
        const colours = kinds
            .filter((kind) => !["constant", "attribute"].includes(kind))
            .filter((kind) => !["annotation", "meta"].includes(kind))
            .map(
                (kind) =>
                    new RegExp(`\\.code-${kind}\\b[^{}]*\\{color:(#\\w+)`).exec(
                        css,
                    )?.[1],
            );

        expect(new Set(colours).size).toBe(colours.length);
    });
});

describe("the font", () => {
    it("is Fira Code from Google Fonts unless one is named", async () => {
        const css = await loadCodeTheme({ theme: "dark" });

        expect(css).toContain(
            '.code-block,.code-block code{font-family:"Fira Code",monospace}',
        );
        expect(css).toContain(
            '@font-face{font-family:"Fira Code";font-style:normal;font-weight:400;font-display:swap;src:url(https://fonts.gstatic.com/s/firacode/',
        );
        expect(css).not.toContain("@import");
    });

    it.each([
        ["JetBrains Mono", '"JetBrains Mono"'],
        ["M PLUS 1 Code", '"M PLUS 1 Code"'],
        ["Fira Code", '"Fira Code"'],
        ["Menlo", "Menlo"],
        ["monospace", "monospace"],
        ["var(--font-code)", "var(--font-code)"],
        ["'Cascadia Code', Menlo", "'Cascadia Code', Menlo"],
        ["Cascadia Code, Menlo", "Cascadia Code, Menlo"],
    ])("is %s when named, and nothing is loaded", async (font, written) => {
        const css = await loadCodeTheme({ theme: "dark", font });

        expect(css).toContain(
            `.code-block,.code-block code{font-family:${written},monospace}`,
        );
        expect(css).not.toMatch(/@font-face|url\(/);
    });
});

/** The WCAG contrast of two colours written as `#rrggbb`. */
function getContrast(first: string, second: string): number {
    const [low = 0, high = 0] = [
        getLuminance(first),
        getLuminance(second),
    ].sort((a, b) => a - b);

    return (high + 0.05) / (low + 0.05);
}

/** The relative luminance of a colour written as `#rrggbb`. */
function getLuminance(colour: string): number {
    const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
        const value = Number.parseInt(colour.slice(start, start + 2), 16) / 255;

        return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
