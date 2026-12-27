import { parseHtml } from "../parse-html/parse-html.js";
import type { HtmlNodeType } from "../parse-html/parse-html.type.js";
import type { JsonObjectType } from "../types/json-object.type.js";
import { readJsonObjects } from "../utils/json-ld.util.js";
import { readMediaType } from "../utils/media-type.util.js";

/**
 * Returns every JSON-LD object of a page as one flat list.
 *
 * The blocks are the `<script>` elements whose `type` is
 * `application/ld+json`, in any case and with any parameters, such as
 * `charset`. Those in `template` or `svg` are not read. The objects come in
 * document order. Arrays and `@graph` are opened: an object of a graph gets
 * the outer `@context` when it has none of its own, and an object that holds
 * only `@graph` and `@context` is not listed. Other nested objects stay where
 * they are, and `@id` references are not followed. Values that are not objects
 * are left out. The outer `@context` is not copied: the objects of a graph
 * that take it hold the same value.
 *
 * A block that is not valid JSON gives nothing and the others still count.
 * That includes a block inside `<!-- -->` or CDATA markers and one with a line
 * break inside a string. `__proto__` keys are dropped. References such as `&amp;` in a value are not
 * decoded, as in any script. Every value comes from the page: check its type
 * before you use it. Nothing throws.
 *
 * @example
 * extractJsonLd('<script type="application/ld+json">{"@type":"Product","name":"Tea"}</script>') // [{ "@type": "Product", name: "Tea" }]
 * extractJsonLd('<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Person"}]}</script>') // [{ "@context": "https://schema.org", "@type": "Person" }]
 * extractJsonLd('<script type="application/ld+json">{oops}</script>') // []
 * @see {@link extractHtmlMetadata} Reads the title, author and other page details.
 */
export function extractJsonLd(html: string): JsonObjectType[] {
    const objects: JsonObjectType[] = [];
    collectObjects(parseHtml(html), objects);

    return objects;
}

/** Adds the objects of the JSON-LD blocks among the nodes and inside them. */
function collectObjects(
    nodes: readonly HtmlNodeType[],
    objects: JsonObjectType[],
): void {
    for (const node of nodes) {
        if (
            node.type !== "element" ||
            node.name === "svg" ||
            node.name === "template"
        ) {
            continue;
        }

        const type = readMediaType(node.attributes.type);
        const [child] = node.children;
        if (node.name !== "script") collectObjects(node.children, objects);
        else if (type === "application/ld+json" && child?.type === "text") {
            // One at a time, as a block can hold very many objects.
            for (const object of readJsonObjects(child.text)) {
                objects.push(object);
            }
        }
    }
}
