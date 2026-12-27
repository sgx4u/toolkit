import type { XmlElementNodeType } from "../parse-xml/parse-xml.type.js";

export type FindXmlElementsArgumentsType = {
    /** The element to search inside, such as the result of `parseXml`. */
    element: XmlElementNodeType;

    /**
     * The names to follow from the children of `element`, joined by `/`, such
     * as `"channel/item"`. A name matches as written, prefix and case
     * included. The name of `element` itself is not part of the path.
     */
    path: string;
};
