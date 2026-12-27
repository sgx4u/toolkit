import type { XmlElementNodeType } from "../parse-xml/parse-xml.type.js";

/** A value that is written as text. */
export type CreateXmlElementValueType = string | number | boolean;

/**
 * Child elements by name, in the order of the keys. A value is the content of
 * one child, and a list gives one child of that name for each item. A child
 * named `children` cannot be a list, so that a ready element is not accepted
 * as a value.
 */
export type CreateXmlElementRecordType = {
    [name: string]:
        | CreateXmlElementValueType
        | CreateXmlElementRecordType
        | (CreateXmlElementValueType | CreateXmlElementRecordType)[]
        | undefined;
    children?:
        CreateXmlElementValueType | CreateXmlElementRecordType | undefined;
};

/** Arguments of `createXmlElement`. */
export type CreateXmlElementArgumentsType = {
    /** The tag name, with its prefix if it has one. */
    name: string;
    /**
     * The attributes by name. A number or boolean is written as `String` writes
     * it, and an attribute that is `undefined` is left out.
     *
     * @defaultValue {}
     */
    attributes?: Record<string, CreateXmlElementValueType | undefined>;
    /**
     * What is inside the element: a text, number or boolean; a record of child
     * names to their content, where `undefined` leaves a child out; or a list
     * of ready elements, for children with attributes or names that take
     * turns. Without it, or with `""`, the element is empty. TypeScript does
     * not take a record typed with an `interface`, which has no index
     * signature; declare it with `type`.
     */
    content?:
        | CreateXmlElementValueType
        | CreateXmlElementRecordType
        | XmlElementNodeType[];
};
