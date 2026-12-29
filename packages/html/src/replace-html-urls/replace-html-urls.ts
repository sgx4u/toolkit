import { escapeHtml } from "../escape-html/escape-html.js";
import { readHtmlSource } from "../parse-html/parse-html.js";
import type { HtmlStartTagType } from "../parse-html/parse-html.js";
import { applyHtmlEdits } from "../utils/html-edits.util.js";
import type { HtmlEditType } from "../utils/html-edits.util.js";
import { readSourceSet } from "../utils/source-set.util.js";
import type { SourceItemType } from "../utils/source-set.util.js";
import type { ReplaceHtmlUrlsArgumentsType } from "./replace-html-urls.type.js";

/** The attributes that hold addresses, whatever element they are on. */
const urlAttributes: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "action background cite formaction href imagesrcset longdesc manifest ping poster src srcset xlink:href".split(
        " ",
    ),
);

/**
 * Passes every address in HTML to a function and writes back the ones it
 * changes.
 *
 * The addresses are those of `href`, `src`, `srcset`, `imagesrcset`, `poster`,
 * `action`, `formaction`, `cite`, `ping`, `background`, `longdesc`,
 * `manifest` and `xlink:href`, and `data` of `<object>`, in document order.
 * `replace` is called once for each candidate of a `srcset` or `imagesrcset`,
 * whose descriptors stay, and once for each address of a `ping`. It gets each
 * address as written, such as `#top`, `cid:logo` or `javascript:x()`, apart
 * from decoded references and surrounding whitespace. An empty value is not
 * passed. `<base href>` is passed like any other address and is not applied to
 * the others; its `tag` is `"base"`.
 *
 * Only a changed value is written again, escaped, and everything else stays as
 * it was, with the doctype, comments and the line breaks outside that value. In
 * a list, whitespace in a returned address is percent-encoded and `""` removes
 * the item. Addresses in `style` and `<meta content>` attributes, in the
 * content of `<style>`, `<script>` and `<noscript>`, and in comments are not
 * read. This does not sanitize, and what `replace` returns is
 * not checked: call {@link sanitizeHtml} last on HTML that is not yours.
 * Nothing throws unless `replace` does.
 *
 * @throws Whatever `replace` throws. The function throws nothing else.
 * @example
 * replaceHtmlUrls({ html: '<a href="/a">A</a>', replace: ({ url }) => new URL(url, "https://a.com").href }) // '<a href="https://a.com/a">A</a>'
 * replaceHtmlUrls({ html: '<img srcset="a.png 1x, b.png 2x">', replace: ({ url }) => `/cdn/${url}` }) // '<img srcset="/cdn/a.png 1x, /cdn/b.png 2x">'
 * replaceHtmlUrls({ html: "<img src=cid:logo>", replace: ({ url }) => (url === "cid:logo" ? "/logo.png" : undefined) }) // '<img src="/logo.png">'
 * @see {@link extractHtmlLinks} Lists the links with their text.
 * @see {@link sanitizeHtml} Removes unsafe addresses and elements.
 * @see {@link linkifyHtml} Makes links of the bare addresses in the text.
 * @see {@link findHtmlElements} Finds elements to change in other ways.
 */
export function replaceHtmlUrls({
    html,
    replace,
}: ReplaceHtmlUrlsArgumentsType): string {
    const edits: HtmlEditType[] = [];
    readHtmlSource(html, (tag) => collectEdits(tag, replace, edits));

    return applyHtmlEdits(html, edits);
}

/** Adds an edit for each attribute of the tag whose addresses change. */
function collectEdits(
    { element, values }: HtmlStartTagType,
    replace: ReplaceHtmlUrlsArgumentsType["replace"],
    edits: HtmlEditType[],
): void {
    const { name: tag, attributes } = element;
    for (const [attribute, { start, end, before, after }] of values) {
        const isAddress =
            urlAttributes.has(attribute) ||
            (tag === "object" && attribute === "data");
        if (!isAddress) continue;

        const value = attributes[attribute]!;
        const changed = replaceValue(value, attribute, (url) =>
            replace({ url, tag, attribute }),
        );
        if (changed === undefined) continue;
        const text = `${before}${escapeHtml(changed)}${after}`;
        edits.push({ start, end, text });
    }
}

/** The value with its new addresses, or `undefined` when none changes. */
function replaceValue(
    value: string,
    attribute: string,
    replace: (url: string) => string | undefined,
): string | undefined {
    const isSourceSet = attribute === "srcset" || attribute === "imagesrcset";
    if (!isSourceSet && attribute !== "ping") {
        const url = value.trim();
        if (url === "") return undefined;
        const next = replace(url);

        return next === url ? undefined : next;
    }

    const items = isSourceSet ? readSourceSet(value) : readSpaceList(value);
    let output = "";
    let kept = 0;
    let isChanged = false;
    for (const { url, start, end } of items) {
        const next = replace(url);
        if (next === undefined || next === url) continue;
        isChanged = true;
        output += value.slice(kept, start) + encodeItem(next, isSourceSet);
        kept = next === "" ? end : start + url.length;
    }

    return isChanged ? output + value.slice(kept) : undefined;
}

/** The addresses of a list separated by whitespace. */
function readSpaceList(value: string): SourceItemType[] {
    return [...value.matchAll(/[^\t\n\f\r ]+/g)].map((match) => ({
        url: match[0],
        start: match.index,
        end: match.index + match[0].length,
    }));
}

/** Keeps an address from being read as more than one item of its list. */
function encodeItem(url: string, isSourceSet: boolean): string {
    const encoded = url.replaceAll(/[\t\n\f\r ]/g, (space) =>
        encodeURIComponent(space),
    );

    // A comma at either end of a `srcset` address separates candidates.
    return isSourceSet ? encoded.replaceAll(/^,|,$/g, "%2C") : encoded;
}
