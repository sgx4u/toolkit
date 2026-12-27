import type { XmlElementNodeType } from "../parse-xml/parse-xml.type.js";

export type FormatXmlArgumentsType = {
    /** The root element to write, such as the result of `parseXml`. */
    element: XmlElementNodeType;

    /**
     * How many spaces each level is indented, a whole number from 0 to 16.
     * With 0 no line break or indent is added; those inside a text or a
     * comment stay.
     *
     * @defaultValue 2
     */
    indent?: number;

    /**
     * Whether the text starts with
     * `<?xml version="1.0" encoding="UTF-8"?>`.
     *
     * @defaultValue true
     */
    declaration?: boolean;
};
