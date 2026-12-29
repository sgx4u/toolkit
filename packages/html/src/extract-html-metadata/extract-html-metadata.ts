import { parseHtml } from "../parse-html/parse-html.js";
import type {
    HtmlElementNodeType,
    HtmlNodeType,
} from "../parse-html/parse-html.type.js";
import { unescapeHtmlEntities } from "../unescape-html-entities/unescape-html-entities.js";
import type { JsonObjectType } from "../types/json-object.type.js";
import { readJsonObjects } from "../utils/json-ld.util.js";
import { resolveAddress, resolveBase } from "../utils/address.util.js";
import { collapseSpaces } from "../utils/collapse-spaces.util.js";
import { readMediaType } from "../utils/media-type.util.js";
import { getUrlScheme } from "../get-url-scheme/get-url-scheme.js";
import type {
    ExtractHtmlMetadataArgumentsType,
    HtmlFeedType,
    HtmlMetadataType,
} from "./extract-html-metadata.type.js";

/** The media types of a feed. */
const feedTypes: ReadonlySet<string> = /* @__PURE__ */ new Set([
    "application/rss+xml",
    "application/atom+xml",
    "application/feed+json",
]);

/** The JSON-LD types of an article that do not end in `Article`. */
const postingTypes: ReadonlySet<string> = /* @__PURE__ */ new Set([
    "BlogPosting",
    "DiscussionForumPosting",
    "LiveBlogPosting",
    "Report",
    "SocialMediaPosting",
]);

/** What the tags of a page say. */
type PageType = {
    /**
     * The values in document order. Those of a meta tag are under its name, and
     * those of another tag under a key in angle brackets, so a meta tag named
     * `title` is not taken for `<title>`.
     */
    values: Map<string, string[]>;
    /** The `link` elements that point at a feed. */
    feedLinks: HtmlElementNodeType[];
};

/** What a JSON-LD article says about itself. */
type ArticleType = {
    author?: string;
    datePublished?: string;
    dateModified?: string;
};

/**
 * Reads the title, description, picture and other page details of HTML, as a
 * link preview needs them.
 *
 * The call takes the HTML or one arguments object. Open Graph tags come first,
 * then Twitter tags, then `<title>` and the plain meta tags, and the first tag
 * with a value counts. Text is decoded and trimmed, with whitespace collapsed
 * to one space. A page with none of these gives `{}`.
 *
 * The author and the dates come from the `article:` meta tags, then the
 * `author` meta tag, then the first article of the JSON-LD blocks that has
 * them, such as a `NewsArticle` or a `BlogPosting`, also inside an array or
 * `@graph`. An `http` or `https` address is not taken as the name of an author.
 * JSON-LD that is not valid JSON is passed over. `feeds` lists the
 * `rel="alternate"` links of RSS, Atom and JSON Feed, each address once.
 *
 * With `baseUrl`, `image`, `icon`, `canonicalUrl` and the feed addresses are
 * resolved against it,
 * and against the `<base href>` of the page when there is one of at most 2,000
 * characters. An address with
 * a scheme other than `http` or `https`, such as `javascript:` or `data:`, is
 * passed over, and with a base so is one that cannot be read, such as
 * `http://[bad`. Without a base, or when `baseUrl` is not a URL, a relative
 * address stays as written.
 *
 * Every value comes from the page: escape it before it goes into HTML, and
 * check an address before a server fetches it. Nothing throws.
 *
 * @example
 * extractHtmlMetadata('<title>Docs</title><meta name="description" content="How to">') // { title: "Docs", description: "How to" }
 * extractHtmlMetadata('<script type="application/ld+json">{"@type":"BlogPosting","author":{"name":"Ada"},"datePublished":"2026-01-02"}</script>') // { author: "Ada", publishedTime: "2026-01-02" }
 * extractHtmlMetadata('<link rel="alternate" type="application/rss+xml" href="/feed">') // { feeds: [{ url: "/feed", type: "application/rss+xml" }] }
 * extractHtmlMetadata({ html: '<meta property="og:image" content="/a.png">', baseUrl: "https://a.com/p" }) // { image: "https://a.com/a.png" }
 * @see {@link extractJsonLd} Returns every JSON-LD object of the page.
 * @see {@link extractHtmlLinks} Returns the links of the page.
 * @see {@link findHtmlElements} Finds other tags.
 * @see {@link escapeHtml} Makes a value safe to show.
 */
export function extractHtmlMetadata(
    input: string | ExtractHtmlMetadataArgumentsType,
): HtmlMetadataType {
    const { html, baseUrl }: ExtractHtmlMetadataArgumentsType =
        typeof input === "string" ? { html: input } : input;
    const values = new Map<string, string[]>();
    const feedLinks: HtmlElementNodeType[] = [];
    readPage(parseHtml(html), { values, feedLinks });
    const base = resolveBase(values.get("<base>")?.[0], baseUrl);
    const text = (...keys: string[]): string | undefined =>
        keys
            .flatMap((key) => values.get(key) ?? [])
            .map(collapseSpaces)
            .find((value) => value !== "");
    const address = (...keys: string[]): string | undefined => {
        for (const key of keys) {
            for (const value of values.get(key) ?? []) {
                const resolved = resolveAddress(value.trim(), base);
                if (resolved !== undefined) return resolved;
            }
        }

        return undefined;
    };
    const article = readArticle(values.get("<ld+json>") ?? []);
    const author = [text("article:author"), text("author")].find(
        (value) => value !== undefined && !isWebAddress(value),
    );
    const feeds = readFeeds(feedLinks, base);
    const metadata: Record<
        Exclude<keyof HtmlMetadataType, "feeds">,
        string | undefined
    > = {
        title: text("og:title", "twitter:title", "<title>"),
        description: text(
            "og:description",
            "twitter:description",
            "description",
        ),
        image: address(
            "og:image",
            "og:image:url",
            "og:image:secure_url",
            "twitter:image",
            "twitter:image:src",
        ),
        siteName: text("og:site_name", "application-name"),
        canonicalUrl: address("og:url", "<canonical>"),
        icon: address("<icon>", "<apple-touch-icon>"),
        language: text("<lang>", "og:locale")?.replaceAll("_", "-"),
        type: text("og:type"),
        author: author ?? article.author,
        publishedTime: text("article:published_time") ?? article.datePublished,
        modifiedTime: text("article:modified_time") ?? article.dateModified,
    };

    return {
        ...Object.fromEntries(
            Object.entries(metadata).filter(([, value]) => value !== undefined),
        ),
        ...(feeds.length === 0 ? {} : { feeds }),
    };
}

/** Gathers what the tags of the page say. */
function readPage(nodes: readonly HtmlNodeType[], page: PageType): void {
    for (const node of nodes) {
        // A `title` in a picture or a template is not the title of the page.
        if (
            node.type !== "element" ||
            node.name === "svg" ||
            node.name === "template"
        ) {
            continue;
        }

        if (isFeedLink(node)) {
            page.feedLinks.push(node);
            continue;
        }

        for (const [key, value] of readTag(node)) {
            const list = page.values.get(key);
            if (list === undefined) page.values.set(key, [value]);
            else list.push(value);
        }

        readPage(node.children, page);
    }
}

/** Whether an element is a `link` to an RSS, Atom or JSON feed. */
function isFeedLink({ name, attributes }: HtmlElementNodeType): boolean {
    const { rel, href, type } = attributes;

    return (
        name === "link" &&
        href !== undefined &&
        feedTypes.has(readMediaType(type)) &&
        readTokens(rel).includes("alternate")
    );
}

/** The words of a `rel` in lowercase. */
function readTokens(rel = ""): string[] {
    return rel.toLowerCase().split(/\s+/);
}

/** The keys and values one element gives. */
function readTag({
    name,
    attributes,
    children,
}: HtmlElementNodeType): [string, string][] {
    const { property, name: metaName, content, rel, href, lang } = attributes;
    if (name === "meta" && content !== undefined) {
        const key = (property ?? metaName)?.toLowerCase();

        // Keys in angle brackets stand for other tags.
        return key === undefined || key.startsWith("<") ? [] : [[key, content]];
    }
    if (name === "link" && href !== undefined) {
        return readTokens(rel)
            .filter((token) =>
                ["canonical", "icon", "apple-touch-icon"].includes(token),
            )
            .map((token) => [`<${token}>`, href]);
    }

    const isJsonLd =
        name === "script" &&
        readMediaType(attributes.type) === "application/ld+json";
    if (isJsonLd || name === "title") {
        const [child] = children;
        const key = isJsonLd ? "<ld+json>" : "<title>";

        return child?.type === "text" ? [[key, child.text]] : [];
    }
    if (name === "base" && href !== undefined) return [["<base>", href]];
    if (name === "html" && lang !== undefined) return [["<lang>", lang]];

    return [];
}

/** The author and dates of the first articles of the JSON-LD blocks. */
function readArticle(blocks: readonly string[]): ArticleType {
    const objects = blocks.flatMap(readJsonObjects);
    // An author may only point at a person described elsewhere by `@id`.
    const names = new Map<unknown, unknown>(
        objects
            .filter((object) => object["@id"] !== undefined && object.name)
            .map((object) => [object["@id"], object.name]),
    );
    const article: ArticleType = {};
    for (const object of objects) {
        if (!isArticle(object["@type"])) continue;
        const author = [object.author]
            .flat()
            .map((entry) => readName(entry, names))
            .filter((entry) => entry !== undefined)
            .join(", ");
        if (author !== "") article.author ??= author;
        for (const key of ["datePublished", "dateModified"] as const) {
            const date = object[key];
            if (typeof date === "string" && date.trim() !== "") {
                article[key] ??= date.trim();
            }
        }
    }

    return article;
}

/** Whether a text is a web address, which is no name of a person. */
function isWebAddress(text: string): boolean {
    const scheme = getUrlScheme(text);

    return scheme === "http" || scheme === "https";
}

/** The feeds of the page, each address once. */
function readFeeds(
    links: readonly HtmlElementNodeType[],
    base: string | undefined,
): HtmlFeedType[] {
    const feeds = new Map<string, HtmlFeedType>();
    for (const { attributes } of links) {
        const url = resolveAddress(attributes.href!.trim(), base);
        if (url === undefined || feeds.has(url)) continue;
        const title = collapseSpaces(attributes.title ?? "");
        feeds.set(url, {
            url,
            ...(title === "" ? {} : { title }),
            type: readMediaType(attributes.type),
        });
    }

    return [...feeds.values()];
}

/** Whether a JSON-LD `@type` names an article. */
function isArticle(type: unknown): boolean {
    return [type]
        .flat()
        .some(
            (name) =>
                typeof name === "string" &&
                (name.endsWith("Article") || postingTypes.has(name)),
        );
}

/** The name of an author given as text or as an object. */
function readName(
    author: unknown,
    names: ReadonlyMap<unknown, unknown>,
): string | undefined {
    let name = author;
    if (author !== null && typeof author === "object") {
        const object = author as JsonObjectType;
        name = object.name ?? names.get(object["@id"]);
    }
    if (typeof name !== "string") return undefined;
    const text = collapseSpaces(unescapeHtmlEntities(name));

    return text === "" || isWebAddress(text) ? undefined : text;
}
