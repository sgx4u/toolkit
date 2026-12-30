/** The colours of a theme. */
export type CodeThemeType = {
    background: string;
    text: string;
    comment: string;
    string: string;
    regex: string;
    /** Numbers and constants. */
    number: string;
    keyword: string;
    operator: string;
    function: string;
    /** Types and annotations. */
    type: string;
    /** Properties and attributes. */
    property: string;
    variable: string;
    tag: string;
    inserted: string;
    deleted: string;
};

/** Writes a theme and its font as CSS that applies inside `.code-block`. */
export function formatThemeCss(theme: CodeThemeType, font: string): string {
    const rules: [kinds: string, colour: string][] = [
        ["comment meta", theme.comment],
        ["string", theme.string],
        ["regex", theme.regex],
        ["number constant", theme.number],
        ["keyword", theme.keyword],
        ["operator", theme.operator],
        ["function", theme.function],
        ["type annotation", theme.type],
        ["property attribute", theme.property],
        ["variable", theme.variable],
        ["tag", theme.tag],
        ["inserted", theme.inserted],
        ["deleted", theme.deleted],
    ];

    return [
        `.code-block{background:${theme.background};color:${theme.text};padding:1em;overflow-x:auto;border-radius:.5em;line-height:1.5;tab-size:4}`,
        // Browsers give `code` a font of its own, so it is named as well.
        `.code-block,.code-block code{font-family:${formatFontFamily(font)},monospace}`,
        ...rules.map(
            ([kinds, colour]) =>
                `${kinds
                    .split(" ")
                    .map((kind) => `.code-block .code-${kind}`)
                    .join(",")}{color:${colour}}`,
        ),
        ".code-block .code-comment{font-style:italic}",
    ].join("\n");
}

/** Quotes a font name with a space, since a word such as the 1 of `M PLUS 1 Code` is not valid without quotes. A CSS list stays as it is. */
function formatFontFamily(font: string): string {
    return font.includes(" ") && !/["',(]/.test(font) ? `"${font}"` : font;
}
