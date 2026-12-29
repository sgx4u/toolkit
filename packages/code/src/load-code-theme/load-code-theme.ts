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
 * `code-block`, sets that element's colours, padding and scrolling, and
 * leaves the font to the page.
 *
 * Light themes are `light`, `paper`, `rose`, `frost` and `sage`. Dark themes
 * are `dark`, `midnight`, `forest`, `sunset` and `contrast`. Every colour has a contrast
 * of at least 4.5 on its background, and of at least 7 in `contrast`. For a
 * theme that follows the reader's setting, load two and wrap the second in
 * `@media (prefers-color-scheme: dark) { … }`.
 *
 * @throws Rejects when the file of the theme cannot be loaded.
 * @decision The theme is a named field although it is the only one, so that a call says what the value is and an editor lists the themes.
 * @example
 * await loadCodeTheme({ theme: "midnight" }) // ".code-block{background:#0d1323;…"
 * @see {@link highlightCode} Writes the HTML this CSS colours.
 */
export async function loadCodeTheme({
    theme,
}: LoadCodeThemeArgumentsType): Promise<string> {
    return formatThemeCss(await themeLoaders[theme]());
}
