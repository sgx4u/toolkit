import { stringifyHtml } from "../stringify-html/stringify-html.js";
import { findXmlElements, getXmlText } from "@sgx4u/data-format";
import type { XmlElementNodeType } from "@sgx4u/data-format";
import { namespaces } from "../constants/namespaces.constant.js";
import { isFullHttpUrl } from "../utils/http-url.util.js";

/** A longer base address is not used, which keeps resolving linear. */
const maximumBaseLength = 2000;

/** The prefix of each known namespace. `""` is for elements without one. */
const prefixByUri: ReadonlyMap<string, string> =
    /* @__PURE__ */ mapPrefixesByUri();

/** A feed document with its names made the same, ready to be read. */
export type FeedDocumentType = {
    root: XmlElementNodeType;
    /** The base address of each element that has one. */
    bases: Map<XmlElementNodeType, string>;
    /** The address the feed was fetched from. */
    url: string | undefined;
    /** Used for an element without a base: the link of the channel. */
    fallbackBase: string | undefined;
};

/** What holds for every element of one document. */
type WalkType = {
    /** The URI declared for each prefix, the innermost last. */
    scope: Map<string, string[]>;
    /** The default namespace of the root, whose elements keep their name. */
    rootUri: string | undefined;
    /** The prefix that is left out, as `atom` is in an Atom document. */
    corePrefix: string;
};

/**
 * Renames every element to a fixed prefix by its namespace, drops comments and
 * notes the base address of each element. Returns `undefined` when the root is
 * not the root of a feed.
 */
export function readFeedDocument(
    root: XmlElementNodeType,
    url: string | undefined,
): FeedDocumentType | undefined {
    const [prefix, local] = splitName(root.name);
    const declared =
        root.attributes[prefix === "" ? "xmlns" : `xmlns:${prefix}`];
    const uri = declared === undefined ? undefined : normalizeUri(declared);
    const isAtom =
        local === "feed" &&
        (uri === undefined || prefixByUri.get(uri) === "atom");
    const isRdf =
        local === "RDF" &&
        (uri === undefined || prefixByUri.get(uri) === "rdf");
    if (!isAtom && !isRdf && local !== "rss") return undefined;

    const defaultUri = root.attributes["xmlns"];
    const walk: WalkType = {
        scope: new Map(),
        rootUri:
            defaultUri === undefined ? undefined : normalizeUri(defaultUri),
        corePrefix: isAtom ? "atom" : "",
    };
    renameElement(root, walk);
    root.name = isAtom ? "feed" : isRdf ? "rdf:RDF" : "rss";
    const address = url !== undefined && isFullHttpUrl(url) ? url : undefined;
    const bases = new Map<XmlElementNodeType, string>();
    collectBases(root, address, bases);

    return { root, bases, url: address, fallbackBase: undefined };
}

/**
 * Sets the link of the channel as the last base. Without a `url`, a relative
 * `xml:base` is resolved against it.
 */
export function useChannelLink(
    document: FeedDocumentType,
    link: string | undefined,
): void {
    document.fallbackBase = link;
    if (document.url !== undefined || link === undefined) return;
    document.bases = new Map();
    collectBases(document.root, link, document.bases);
}

/** The first child of this name. */
export function findChild(
    element: XmlElementNodeType,
    name: string,
): XmlElementNodeType | undefined {
    return findChildren(element, name)[0];
}

/** Every child of this name. */
export function findChildren(
    element: XmlElementNodeType,
    name: string,
): XmlElementNodeType[] {
    return findXmlElements({ element, path: name });
}

/** The trimmed text of the first child of this name, or `""`. */
export function readText(element: XmlElementNodeType, name: string): string {
    return getXmlText({ element, path: name })?.trim() ?? "";
}

/** The trimmed text of each child of this name that has some. */
export function readTexts(element: XmlElementNodeType, name: string): string[] {
    return findChildren(element, name)
        .map((child) => getXmlText(child).trim())
        .filter((text) => text !== "");
}

/**
 * The HTML inside an element. It is usually written as text; elements that were
 * left unescaped are written back as HTML.
 */
export function readMarkup(element: XmlElementNodeType | undefined): string {
    if (element === undefined) return "";
    const hasElements = element.children.some(
        (child) => child.type === "element",
    );

    return (
        hasElements ? stringifyHtml(element.children) : getXmlText(element)
    ).trim();
}

/**
 * An address of an element as an absolute `http` or `https` one, or
 * `undefined`. An absolute address is kept as written.
 */
export function readAddress(
    document: FeedDocumentType,
    element: XmlElementNodeType,
    value: string | undefined,
): string | undefined {
    return resolveFeedAddress(
        value,
        document.bases.get(element) ?? document.fallbackBase,
    );
}

/** Resolves an address against a base, keeping only `http` and `https`. */
export function resolveFeedAddress(
    value: string | undefined,
    base: string | undefined,
): string | undefined {
    const address = value?.trim();
    if (address === undefined || address === "") return undefined;
    if (isFullHttpUrl(address)) return address;
    if (base === undefined || base.length > maximumBaseLength) return undefined;
    if (!URL.canParse(address, base)) return undefined;
    const { href, protocol } = new URL(address, base);

    return protocol === "http:" || protocol === "https:" ? href : undefined;
}

/** Splits `prefix:local`. A name without a prefix has `""`. */
function splitName(name: string): [string, string] {
    const colon = name.indexOf(":");

    return colon === -1
        ? ["", name]
        : [name.slice(0, colon), name.slice(colon + 1)];
}

/** A namespace URI without what differs between the ways it is written. */
function normalizeUri(uri: string): string {
    const text = uri
        .trim()
        .toLowerCase()
        .replace(/^https:/, "http:");

    return text.endsWith("/") || text.endsWith("#") ? text.slice(0, -1) : text;
}

/** Renames one element and everything inside it. */
function renameElement(element: XmlElementNodeType, walk: WalkType): void {
    const declared = declareNamespaces(element, walk.scope);
    element.name = readName(element.name, walk);
    element.attributes = renameAttributes(element.attributes, walk);

    element.children = element.children.filter(
        (child) => child.type !== "comment",
    );
    for (const child of element.children) {
        if (child.type === "element") renameElement(child, walk);
    }
    for (const prefix of declared) walk.scope.get(prefix)!.pop();
}

/** Notes the base address of an element and of everything inside it. */
function collectBases(
    element: XmlElementNodeType,
    parentBase: string | undefined,
    bases: Map<XmlElementNodeType, string>,
): void {
    const written = element.attributes["xml:base"];
    const base =
        written === undefined
            ? parentBase
            : (resolveFeedAddress(written, parentBase) ?? parentBase);
    // A base too long to use is kept, so that no other one stands in for it.
    if (base !== undefined) bases.set(element, base);
    for (const child of element.children) {
        if (child.type === "element") collectBases(child, base, bases);
    }
}

/** Puts the namespaces an element declares in scope and names their prefixes. */
function declareNamespaces(
    element: XmlElementNodeType,
    scope: Map<string, string[]>,
): string[] {
    const declared: string[] = [];
    for (const [name, value] of Object.entries(element.attributes)) {
        if (name !== "xmlns" && !name.startsWith("xmlns:")) continue;
        const prefix = name.slice(6);
        const stack = scope.get(prefix) ?? [];
        stack.push(normalizeUri(value));
        scope.set(prefix, stack);
        declared.push(prefix);
    }

    return declared;
}

/** The name an element is read by. */
function readName(name: string, walk: WalkType): string {
    const [prefix, local] = splitName(name);
    const uri = walk.scope.get(prefix)?.at(-1);
    let canonical: string | undefined = prefix;
    // An undeclared usual prefix is taken at its word.
    if (uri !== undefined && uri !== "") {
        canonical =
            prefix === "" && uri === walk.rootUri ? "" : prefixByUri.get(uri);
    }
    // An element of an unknown namespace must not look like a feed element.
    if (canonical === undefined) return `?:${local}`;
    if (canonical === walk.corePrefix || canonical === "xhtml") return local;

    return canonical === "" ? local : `${canonical}:${local}`;
}

/** Gives prefixed attributes, such as `rdf:about`, their fixed prefix. */
function renameAttributes(
    attributes: Record<string, string>,
    walk: WalkType,
): Record<string, string> {
    return Object.fromEntries(
        Object.entries(attributes).map(([name, value]) => {
            const [prefix, local] = splitName(name);
            const uri = walk.scope.get(prefix)?.at(-1);
            const canonical =
                uri === undefined || prefix === ""
                    ? undefined
                    : prefixByUri.get(uri);

            return [
                canonical === undefined || canonical === ""
                    ? name
                    : `${canonical}:${local}`,
                value,
            ];
        }),
    );
}

/** The prefixes by their namespace URI, in the form a URI is compared in. */
function mapPrefixesByUri(): ReadonlyMap<string, string> {
    return new Map(
        (
            [
                ...Object.entries(namespaces).map(
                    ([prefix, uri]): [string, string] => [uri, prefix],
                ),
                [
                    "https://github.com/Podcastindex-org/podcast-namespace/blob/main/docs/1.0.md",
                    "podcast",
                ],
                ["http://www.w3.org/1999/02/22-rdf-syntax-ns#", "rdf"],
                ["http://purl.org/rss/1.0/", ""],
                ["http://my.netscape.com/rdf/simple/0.9/", ""],
                ["http://www.w3.org/1999/xhtml", ""],
                ["http://www.w3.org/2000/svg", ""],
                ["http://www.w3.org/1998/Math/MathML", ""],
            ] as [string, string][]
        ).map(([uri, prefix]) => [normalizeUri(uri), prefix]),
    );
}
