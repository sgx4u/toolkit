import type {
    XmlElementNodeType,
    XmlNodeType,
} from "../parse-xml/parse-xml.type.js";
import type {
    CreateXmlElementArgumentsType,
    CreateXmlElementValueType,
} from "./create-xml-element.type.js";

/**
 * Builds an element, and everything below it, from plain values, ready for
 * `formatXml`.
 *
 * Numbers and booleans become text as `String` writes them. The keys of a
 * record are the names of the children, in the order `Object.keys` gives, so
 * names that are whole numbers come first. Ready elements in a list are used
 * as they are, not copied. Names, characters and depth are not checked here:
 * `formatXml` throws for the names and characters XML cannot hold and for an
 * element more than 500 deep.
 *
 * @throws {RangeError} When a number is `NaN` or infinite.
 * @example
 * formatXml({
 *     element: createXmlElement({
 *         name: "url",
 *         content: { loc: "https://a.com/?b=1&c=2", priority: 0.8, tag: ["x", "y"] },
 *     }),
 *     indent: 0,
 *     declaration: false,
 * });
 * // "<url><loc>https://a.com/?b=1&amp;c=2</loc><priority>0.8</priority><tag>x</tag><tag>y</tag></url>"
 * @example
 * createXmlElement({ name: "price", attributes: { currency: "INR" }, content: 7 });
 * // { type: "element", name: "price", attributes: { currency: "INR" },
 * //   children: [{ type: "text", text: "7" }] }
 * @see {@link formatXml}
 */
export function createXmlElement({
    name,
    attributes = {},
    content,
}: CreateXmlElementArgumentsType): XmlElementNodeType {
    const written: [string, string][] = [];
    for (const [attribute, value] of Object.entries(attributes)) {
        if (value === undefined) continue;
        const label = `attribute ${attribute} of <${name}>`;
        written.push([attribute, writeValue(value, label)]);
    }

    return {
        type: "element",
        name,
        attributes: Object.fromEntries(written),
        children: buildChildren(name, content),
    };
}

/** The text of a value; `label` names it in the error. */
function writeValue(value: CreateXmlElementValueType, label: string): string {
    if (typeof value === "number" && !Number.isFinite(value)) {
        throw new RangeError(
            `createXmlElement: ${label} must be a finite number, received ${String(value)}`,
        );
    }

    return String(value);
}

/** The nodes inside the element `name`. */
function buildChildren(
    name: string,
    content: CreateXmlElementArgumentsType["content"],
): XmlNodeType[] {
    if (content === undefined) return [];
    if (Array.isArray(content)) return [...content];
    if (typeof content !== "object") {
        const text = writeValue(content, `content of <${name}>`);

        return text === "" ? [] : [{ type: "text", text }];
    }

    const children: XmlNodeType[] = [];
    for (const [childName, value] of Object.entries(content)) {
        for (const item of Array.isArray(value) ? value : [value]) {
            if (item === undefined) continue;
            children.push({
                type: "element",
                name: childName,
                attributes: {},
                children: buildChildren(childName, item),
            });
        }
    }

    return children;
}
