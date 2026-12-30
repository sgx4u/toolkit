import { formatThemeCss } from "../utils/format-theme-css.util.js";
import type { CodeThemeType } from "../utils/format-theme-css.util.js";
import type {
    CodeThemeNameType,
    LoadCodeThemeArgumentsType,
} from "./load-code-theme.type.js";

/** How to load each theme. A bundler makes a file of every `import()`. */
const themeLoaders: Record<CodeThemeNameType, () => Promise<CodeThemeType>> = {
    contrast: async () =>
        (await import("../data/contrast-theme.data.js")).contrastTheme,
    dark: async () => (await import("../data/dark-theme.data.js")).darkTheme,
    forest: async () =>
        (await import("../data/forest-theme.data.js")).forestTheme,
    frost: async () => (await import("../data/frost-theme.data.js")).frostTheme,
    light: async () => (await import("../data/light-theme.data.js")).lightTheme,
    midnight: async () =>
        (await import("../data/midnight-theme.data.js")).midnightTheme,
    paper: async () => (await import("../data/paper-theme.data.js")).paperTheme,
    rose: async () => (await import("../data/rose-theme.data.js")).roseTheme,
    sage: async () => (await import("../data/sage-theme.data.js")).sageTheme,
    sunset: async () =>
        (await import("../data/sunset-theme.data.js")).sunsetTheme,
};

/**
 * Loads the CSS of a theme for the HTML of `highlightCode`.
 *
 * Only the theme you name is loaded, and only when you call this, so the
 * number of themes does not slow an app down. Put the CSS in a `<style>`
 * element or a file. It applies inside an element with the class
 * `code-block`, and sets that element's colours, font, padding and scrolling.
 * The size of the text is left to the page.
 *
 * The font is Fira Code, which the reader's browser loads from Google Fonts
 * when the page shows code. Name a `font` to use another one: then nothing is
 * loaded from Google, and your page loads that font. `font: "Fira Code"` uses
 * a copy your page has, and `font: "monospace"` the reader's own font.
 *
 * Light themes are `light`, `paper`, `rose`, `frost` and `sage`. Dark themes
 * are `dark`, `midnight`, `forest`, `sunset` and `contrast`. Every colour has a contrast
 * of at least 4.5 on its background, and of at least 7 in `contrast`. For a
 * theme that follows the reader's setting, load two and wrap the second in
 * `@media (prefers-color-scheme: dark) { … }`.
 *
 * @throws Rejects when the file of the theme cannot be loaded.
 * @decision The theme is a named field although it is the only one, so that a call says what the value is and an editor lists the themes.
 * @decision The default font is Fira Code from Google Fonts, so that code looks the same on every computer and the package holds no font file.
 * @example
 * await loadCodeTheme({ theme: "midnight" }) // ".code-block{background:#0d1323;…"
 * await loadCodeTheme({ theme: "midnight", font: "JetBrains Mono" }) // the same colours in JetBrains Mono
 * @see {@link highlightCode} Writes the HTML this CSS colours.
 */
export async function loadCodeTheme({
    theme,
    font,
}: LoadCodeThemeArgumentsType): Promise<string> {
    const [colours, fontCss] = await Promise.all([
        themeLoaders[theme](),
        font === undefined ? loadFiraCodeCss() : "",
    ]);

    return `${formatThemeCss(colours, font ?? "Fira Code")}${fontCss}`;
}

/** Loads the CSS that fetches Fira Code, on a line of its own. */
async function loadFiraCodeCss(): Promise<string> {
    const { firaCodeCss } = await import("../data/fira-code-font.data.js");

    return `\n${firaCodeCss}`;
}
