import type { XmlElementNodeType } from "../parse-xml/parse-xml.type.js";
import type { FindXmlElementsArgumentsType } from "./find-xml-elements.type.js";

/**
 * Finds every element at a path of names below an element, in the order of
 * the document.
 *
 * The result is always a list, empty when nothing is there, so one match and
 * many are read the same way. Each step looks only at direct children. A path
 * with an empty name, such as `""` or `"/a"`, matches nothing. The elements
 * are the ones in the tree, not copies.
 *
 * @example
 * const feed = parseXml("<rss><channel><item/><item/></channel></rss>");
 * findXmlElements({ element: feed!, path: "channel/item" }).length;
 * // 2
 *
 * @see {@link parseXml}
 */
export function findXmlElements({
    element,
    path,
}: FindXmlElementsArgumentsType): XmlElementNodeType[] {
    let found = [element];
    for (const name of path.split("/")) {
        const matches: XmlElementNodeType[] = [];
        for (const parent of found) {
            for (const child of parent.children) {
                if (child.type === "element" && child.name === name) {
                    matches.push(child);
                }
            }
        }

        found = matches;
        if (found.length === 0) break;
    }

    return found;
}
