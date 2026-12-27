import { extendWordSet } from "../utils/word-set.util.js";
import { voidElements } from "../constants/html-elements.constant.js";
import { parseHtml } from "../parse-html/parse-html.js";
import type {
    HtmlElementNodeType,
    HtmlNodeType,
} from "../parse-html/parse-html.type.js";
import { readSourceSet } from "../utils/source-set.util.js";
import { getUrlScheme } from "../get-url-scheme/get-url-scheme.js";
import { escapeTreeText } from "../utils/escape-text.util.js";
import type { SanitizeHtmlArgumentsType } from "./sanitize-html.type.js";

const defaultTags =
    /* @__PURE__ */ "a abbr b blockquote br caption cite code dd del dfn div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q s samp small span strong sub sup table tbody td tfoot th thead time tr u ul".split(
        " ",
    );

const defaultAttributes: Readonly<Record<string, readonly string[]>> = {
    "*": ["title", "lang", "dir"],
    a: ["href"],
    img: ["src", "alt", "width", "height"],
    ol: ["start"],
    th: ["colspan", "rowspan", "scope"],
    td: ["colspan", "rowspan", "scope"],
    time: ["datetime"],
    blockquote: ["cite"],
    q: ["cite"],
};

/** Elements that are never kept, whatever the caller lists. */
const forbiddenTags: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "script style iframe frame frameset object embed applet svg math template noscript noembed noframes xmp plaintext base meta link".split(
        " ",
    ),
);

/** Elements whose content goes with them when they are not kept. */
const droppedContentTags: ReadonlySet<string> = /* @__PURE__ */ extendWordSet(
    forbiddenTags,
    "title textarea select",
);

/** Attributes whose value holds one address or a list of addresses. */
const urlAttributes: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "action archive background cite codebase data dynsrc formaction href imagesrcset longdesc lowsrc manifest ping poster src srcset usemap xlink:href".split(
        " ",
    ),
);

/** What is kept, as lookup sets. */
type PolicyType = {
    tags: ReadonlySet<string>;
    attributes: ReadonlyMap<string, readonly string[]>;
    schemes: ReadonlySet<string>;
};

/**
 * Removes everything but an allowlist from untrusted HTML.
 *
 * The call takes the HTML or one arguments object. The output is written from
 * a parsed tree, so it is well formed, every value is escaped and quoted, and
 * sanitizing it again changes nothing. An element that is not listed is
 * removed and its text stays; `script`, `style`, `iframe`, `object`, `embed`,
 * `applet`, `frameset`, `svg`, `math`, `template`, `noscript`, `noembed`,
 * `noframes`, `xmp`, `plaintext`, `title`, `textarea` and `select` go with
 * their content. Past the 500 levels of {@link parseHtml} an element is
 * read as empty, so what follows its start tag is sanitized on its own and its
 * text can stay. Comments are removed. Event attributes, `style` and
 * `srcdoc` are never kept, nor are `javascript:` and `vbscript:` addresses,
 * even when listed. An address with another scheme than the allowed ones
 * drops its attribute. An element with `target` gets
 * `rel="noopener noreferrer"`. Nothing throws and no input is mutated.
 *
 * By default the text, list, table, link and image elements stay, with
 * `title`, `lang` and `dir`, `href` on links, `src`, `alt`, `width` and
 * `height` on images, and `http`, `https`, `mailto`, `tel` and relative
 * addresses.
 * `class`, `id` and forms are left out: an `id` or `name` from a stranger can
 * shadow a property of the page, and a form can ask for a password. Limit the
 * size of the input before the call.
 *
 * @example
 * sanitizeHtml('<p onclick="x()">Hi<script>alert(1)</script></p>') // "<p>Hi</p>"
 * sanitizeHtml('<a href="javascript:alert(1)" title="t">x</a>') // '<a title="t">x</a>'
 * sanitizeHtml({ html: "<p>a <b>b</b></p>", allowedTags: ["b"] }) // "a <b>b</b>"
 * @see {@link stripHtml} Returns the readable text.
 * @see {@link linkifyHtml} Links bare addresses after the cleaning.
 * @see {@link highlightHtml} Marks search terms after the cleaning.
 * @see {@link stringifyHtml} Writes a parsed tree back without cleaning it.
 * @see {@link escapeHtml} Shows HTML as text instead of rendering it.
 * @see {@link linkifyText} Makes safe HTML from plain text.
 * @see {@link truncateHtml} Shortens HTML and keeps its formatting.
 * @see {@link replaceHtmlUrls} Changes the addresses before the cleaning.
 * @see {@link addHtmlHeadingIds} Adds heading ids after the cleaning.
 */
export function sanitizeHtml(
    input: string | SanitizeHtmlArgumentsType,
): string {
    const {
        html,
        allowedTags = defaultTags,
        allowedAttributes = defaultAttributes,
        allowedSchemes = ["http", "https", "mailto", "tel"],
    } = typeof input === "string" ? { html: input } : input;
    const policy: PolicyType = {
        tags: new Set(
            allowedTags
                .map((tag) => tag.toLowerCase())
                .filter((tag) => !forbiddenTags.has(tag)),
        ),
        attributes: readAllowedAttributes(allowedAttributes),
        schemes: new Set(allowedSchemes.map((scheme) => scheme.toLowerCase())),
    };

    // Removing an element can leave nesting that parses differently, such as
    // a list item inside a list item. The second pass settles it.
    const first = writeNodes(parseHtml(html), policy);

    return writeNodes(parseHtml(first), policy);
}

/** The listed attributes by element name, all in lowercase. */
function readAllowedAttributes(
    allowedAttributes: Readonly<Record<string, readonly string[]>>,
): Map<string, string[]> {
    const attributes = new Map<string, string[]>();
    for (const [element, names] of Object.entries(allowedAttributes)) {
        const key = element.toLowerCase();
        const listed = names.map((name) => name.toLowerCase());
        attributes.set(key, [...(attributes.get(key) ?? []), ...listed]);
    }

    return attributes;
}

/** Writes the allowed part of the tree. */
function writeNodes(nodes: HtmlNodeType[], policy: PolicyType): string {
    let output = "";
    for (const node of nodes) {
        if (node.type === "text") output += escapeTreeText(node.text);
        else if (node.type === "element") output += writeElement(node, policy);
    }

    return output;
}

/** Writes one element, only its content, or nothing. */
function writeElement(
    element: HtmlElementNodeType,
    policy: PolicyType,
): string {
    const { name, children } = element;
    if (!policy.tags.has(name)) {
        return droppedContentTags.has(name) ? "" : writeNodes(children, policy);
    }

    const start = `<${name}${writeAttributes(element, policy)}>`;
    if (voidElements.has(name)) return start;

    const content = writeNodes(children, policy);
    // The parser drops one line break after these, so one is added.
    const isShifted =
        (name === "pre" || name === "textarea") && content.startsWith("\n");

    return `${start}${isShifted ? "\n" : ""}${content}</${name}>`;
}

/** Writes the allowed attributes, with a safe `rel` next to `target`. */
function writeAttributes(
    element: HtmlElementNodeType,
    policy: PolicyType,
): string {
    const allowed = [
        ...(policy.attributes.get("*") ?? []),
        ...(policy.attributes.get(element.name) ?? []),
    ];
    const kept = new Map(
        Object.entries(element.attributes).filter(
            ([name, value]) =>
                allowed.includes(name) && isSafeAttribute(name, value, policy),
        ),
    );
    if (kept.has("target")) {
        const rel = (kept.get("rel") ?? "").split(/\s+/).filter(Boolean);
        const tokens = new Set([...rel, "noopener", "noreferrer"]);
        kept.set("rel", [...tokens].join(" "));
    }

    return [...kept]
        .map(([name, value]) => ` ${name}="${escapeTreeText(value)}"`)
        .join("");
}

/** Whether a listed attribute may be written with this value. */
function isSafeAttribute(
    name: string,
    value: string,
    policy: PolicyType,
): boolean {
    if (name.startsWith("on") || name === "style" || name === "srcdoc") {
        return false;
    }
    if (!urlAttributes.has(name)) return true;

    let urls = [value];
    if (name === "srcset" || name === "imagesrcset") {
        urls = readSourceSet(value).map(({ url }) => url);
    } else if (name === "ping" || name === "archive") {
        urls = value.split(/[\t\n\f\r ]+/);
    }

    return urls.every((url) => isSafeUrl(url, policy.schemes));
}

/** Whether an address is relative or has an allowed scheme. */
function isSafeUrl(url: string, schemes: ReadonlySet<string>): boolean {
    const scheme = getUrlScheme(url);
    if (scheme === undefined) return true;

    return (
        scheme !== "javascript" && scheme !== "vbscript" && schemes.has(scheme)
    );
}
