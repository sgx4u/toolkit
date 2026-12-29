/** The colours of a theme. */
export type CodeThemeType = {
    background: string;
    text: string;
    comment: string;
    /** Strings and regular expressions. */
    string: string;
    /** Numbers and constants. */
    number: string;
    keyword: string;
    function: string;
    /** Types and annotations. */
    type: string;
    /** Properties, variables and attributes. */
    property: string;
    tag: string;
    inserted: string;
    deleted: string;
};

/** Writes a theme as CSS that applies inside `.code-block`. */
export function formatThemeCss(theme: CodeThemeType): string {
    const rules: [kinds: string, colour: string][] = [
        ["comment meta", theme.comment],
        ["string regex", theme.string],
        ["number constant", theme.number],
        ["keyword", theme.keyword],
        ["function", theme.function],
        ["type annotation", theme.type],
        ["property variable attribute", theme.property],
        ["tag", theme.tag],
        ["inserted", theme.inserted],
        ["deleted", theme.deleted],
    ];

    return [
        `.code-block{background:${theme.background};color:${theme.text};padding:1em;overflow-x:auto;border-radius:.5em;line-height:1.5;tab-size:4}`,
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
