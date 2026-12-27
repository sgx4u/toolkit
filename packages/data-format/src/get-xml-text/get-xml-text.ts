import { findXmlElements } from "../find-xml-elements/find-xml-elements.js";
import type {
    XmlElementNodeType,
    XmlNodeType,
} from "../parse-xml/parse-xml.type.js";
import type { GetXmlTextArgumentsType } from "./get-xml-text.type.js";

/**
 * Reads the text inside an element, or inside the first element at a path
 * below it.
 *
 * The text of every element inside is joined in the order of the document, and
 * comments are left out. Nothing is put between them: `<a>x</a>` and `<b>y</b>`
 * give `"xy"`, also when the document has them on two lines, because `parseXml`
 * drops the layout between elements. Spaces inside a text stay, so trim a text
 * that is written on lines of its own. An empty element gives `""`.
 *
 * @returns `undefined` when there is no element at the path.
 * @example
 * const feed = parseXml("<rss><channel><title>News &amp; more</title></channel></rss>")!;
 * getXmlText({ element: feed, path: "channel/title" }); // "News & more"
 * getXmlText({ element: feed, path: "channel/link" }); // undefined
 * getXmlText(feed); // "News & more"
 * @see {@link findXmlElements} Finds every element at a path.
 */
export function getXmlText(
    getXmlTextArguments: GetXmlTextArgumentsType,
): string | undefined;
// Last, so that `elements.map(getXmlText)` is typed `string[]`.
export function getXmlText(element: XmlElementNodeType): string;
export function getXmlText(
    input: XmlElementNodeType | GetXmlTextArgumentsType,
): string | undefined {
    const element = "children" in input ? input : findXmlElements(input)[0];
    if (element === undefined) return undefined;

    return readText(element);
}

/** Joins the texts of a node. */
function readText(node: XmlNodeType): string {
    if (node.type === "text") return node.text;
    if (node.type === "comment") return "";

    let text = "";
    for (const child of node.children) text += readText(child);

    return text;
}
