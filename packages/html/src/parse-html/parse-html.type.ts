export type HtmlElementNodeType = {
    /** Marks the node as an element. */
    type: "element";
    /** The tag name in lowercase. */
    name: string;
    /** The attributes by lowercase name, with references decoded. */
    attributes: Record<string, string>;
    /** The nodes inside the element, in order. */
    children: HtmlNodeType[];
};

export type HtmlTextNodeType = {
    /** Marks the node as text. */
    type: "text";
    /** The text, with references decoded. */
    text: string;
};

export type HtmlCommentNodeType = {
    /** Marks the node as a comment. */
    type: "comment";
    /** What is between the comment markers. */
    text: string;
};

export type HtmlNodeType =
    HtmlElementNodeType | HtmlTextNodeType | HtmlCommentNodeType;
