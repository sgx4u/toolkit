import { formatXml } from "@sgx4u/data-format";
import type { XmlElementNodeType, XmlNodeType } from "@sgx4u/data-format";

import { namespaces } from "../constants/namespaces.constant.js";
import { disallowedXmlCharacters } from "../constants/xml-characters.constant.js";

/**
 * An element of the text or elements given. Characters XML cannot hold are
 * removed, and attributes and children that are `undefined` are left out.
 */
export function createElement(
    name: string,
    content: string | (XmlElementNodeType | undefined)[] = [],
    attributes: Record<string, string | undefined> = {},
): XmlElementNodeType {
    const children: XmlNodeType[] =
        typeof content === "string"
            ? [{ type: "text", text: clean(content) }]
            : content.filter((child) => child !== undefined);

    return {
        type: "element",
        name,
        attributes: Object.fromEntries(
            Object.entries(attributes).flatMap(([key, value]) =>
                value === undefined ? [] : [[key, clean(value)]],
            ),
        ),
        children,
    };
}

/** An element of a text, or nothing without one. */
export function createTextElement(
    name: string,
    text: string | undefined,
    attributes?: Record<string, string | undefined>,
): XmlElementNodeType | undefined {
    return text ? createElement(name, text, attributes) : undefined;
}

/** Writes the document, declaring on its root the namespaces it uses. */
export function writeXmlDocument(root: XmlElementNodeType): string {
    const prefixes = new Set<string>();
    collectPrefixes(root, prefixes);
    for (const [prefix, uri] of Object.entries(namespaces)) {
        if (prefixes.has(prefix)) root.attributes[`xmlns:${prefix}`] = uri;
    }

    return formatXml({ element: root });
}

/** The text without the characters XML cannot hold. */
function clean(text: string): string {
    return text.replaceAll(disallowedXmlCharacters, "");
}

/** Adds the prefix of every element name. */
function collectPrefixes(
    element: XmlElementNodeType,
    prefixes: Set<string>,
): void {
    const colon = element.name.indexOf(":");
    if (colon !== -1) prefixes.add(element.name.slice(0, colon));
    for (const child of element.children) {
        if (child.type === "element") collectPrefixes(child, prefixes);
    }
}
