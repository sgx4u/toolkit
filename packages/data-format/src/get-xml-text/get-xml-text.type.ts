import type { XmlElementNodeType } from "../parse-xml/parse-xml.type.js";

/** Arguments of `getXmlText`. */
export type GetXmlTextArgumentsType = {
    /** The element the path starts at. */
    element: XmlElementNodeType;
    /** The names on the way, from a child of `element` on, joined with `/`. */
    path: string;
};
