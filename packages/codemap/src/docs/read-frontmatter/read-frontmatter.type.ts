/** A page's frontmatter as keys and values, or what is wrong with it. */
export type FrontmatterResultType =
    | { kind: "frontmatter"; values: Readonly<Record<string, unknown>> }
    | { kind: "problem"; message: string };
