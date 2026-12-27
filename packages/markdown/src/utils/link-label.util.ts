import { readLabel } from "./inline-tokens.util.js";

/** What a document defines for each label, as `normalizeLinkLabel` writes it. */
export type LinkReferencesType<Definition> = Pick<
    ReadonlyMap<string, Definition>,
    "get" | "size"
>;

/**
 * The form in which two reference labels are compared: without case, with
 * each run of whitespace as one space. Lower then upper case, so `ß` and `SS`
 * are one label, as in CommonMark.
 *
 * @example
 * normalizeLinkLabel(" The  Label") // "THE LABEL"
 */
export function normalizeLinkLabel(label: string): string {
    return label.trim().replace(/\s+/g, " ").toLowerCase().toUpperCase();
}

/**
 * The address of each label that a document defines, as written. The first of
 * two equal labels counts.
 *
 * @example
 * readLinkAddresses([{ label: "a", url: "/b" }]).get("A") // "/b"
 */
export function readLinkAddresses(
    definitions: readonly { label: string; url: string }[],
): ReadonlyMap<string, string> {
    const addresses = new Map<string, string>();
    for (const { label, url } of definitions) {
        const key = normalizeLinkLabel(label);
        if (!addresses.has(key)) addresses.set(key, url);
    }

    return addresses;
}

/**
 * The definition that a link names by the label after its `]` at `close`, or
 * by its own text from `start`, with the index after the link.
 *
 * @example
 * readLinkReference("[a]", 1, 2, new Map([["A", "/b"]]))
 * // { definition: "/b", next: 3 }
 */
export function readLinkReference<Definition>(
    text: string,
    start: number,
    close: number,
    references: LinkReferencesType<Definition>,
): { definition: Definition; next: number } | undefined {
    if (references.size === 0) return undefined;
    const written = readLabel(text, close + 1);
    // A label has at most 999 characters, so longer text is not read as one.
    const label =
        written?.text || (close - start > 999 ? "" : text.slice(start, close));
    const definition = references.get(normalizeLinkLabel(label));
    if (definition === undefined) return undefined;

    return { definition, next: written?.next ?? close + 1 };
}
