export type XmlElementNodeType = {
    /** Marks the node as an element. */
    type: "element";
    /** The tag name as written, with its case and prefix. */
    name: string;
    /** The attributes by name as written, with references decoded. */
    attributes: Record<string, string>;
    /** The nodes inside the element, in order. */
    children: XmlNodeType[];
};

export type XmlTextNodeType = {
    /** Marks the node as text. */
    type: "text";
    /** The text, with references decoded and CDATA sections opened. */
    text: string;
};

export type XmlCommentNodeType = {
    /** Marks the node as a comment. */
    type: "comment";
    /** What is between the comment markers. */
    text: string;
};

export type XmlNodeType =
    XmlElementNodeType | XmlTextNodeType | XmlCommentNodeType;
