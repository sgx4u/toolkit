import type { DeclarationNodeFactType } from "../../extract/extract-file-facts/extract-file-facts.type.js";

/** The most characters of one type text a shortened signature keeps. */
const SHORT_TYPE_LENGTH = 60;

/** The most characters a shortened signature keeps. */
const SHORT_SIGNATURE_LENGTH = 160;

/**
 * A declaration's signature from its facts, such as
 * `total(items: CartItem[]): number`. Props show as one `props` object. With
 * `isShort`, a long type text and a long signature end in `…`.
 */
export function formatSignature(options: {
    node: DeclarationNodeFactType;
    name: string;
    isShort?: boolean;
}): string {
    const { node, name, isShort = false } = options;
    const type = (text: string): string =>
        isShort ? shorten(text, SHORT_TYPE_LENGTH) : text;
    const signature = `${formatModifiers(node)}${name}${formatGenerics(node, type)}${formatRest(node, type)}`;

    return isShort ? shorten(signature, SHORT_SIGNATURE_LENGTH) : signature;
}

/** Text cut to a number of characters, its end marked with `…`. */
function shorten(text: string, length: number): string {
    const characters = [...text];

    return characters.length <= length
        ? text
        : `${characters.slice(0, length - 1).join("")}…`;
}

/** `private `, `static `, `get ` and `set `, each when the member has it. */
function formatModifiers(node: DeclarationNodeFactType): string {
    const { visibility, accessor } = node;

    return [
        visibility === undefined ? "" : `${visibility} `,
        node.static === true ? "static " : "",
        accessor === undefined ? "" : `${accessor.replace("-", " ")} `,
    ].join("");
}

/** `<Item extends Bookmark = Bookmark>`, or nothing without generics. */
function formatGenerics(
    node: DeclarationNodeFactType,
    type: (text: string) => string,
): string {
    const generics = node.generics ?? [];
    if (generics.length === 0) {
        return "";
    }

    const texts = generics.map(
        (generic) =>
            `${generic.name}${generic.constraint === undefined ? "" : ` extends ${type(generic.constraint)}`}${generic.default === undefined ? "" : ` = ${type(generic.default)}`}`,
    );

    return `<${texts.join(", ")}>`;
}

/** What follows the name: the parameters and the return type, or the type. */
function formatRest(
    node: DeclarationNodeFactType,
    type: (text: string) => string,
): string {
    const returns = node.returns === undefined ? "" : `: ${type(node.returns)}`;
    if (node.type !== undefined) {
        return `: ${type(node.type)}`;
    }
    if (node.props !== undefined) {
        const props = node.props.map(
            (prop) =>
                `${prop.name}${prop.optional === true ? "?" : ""}: ${type(prop.type)}`,
        );
        const object = props.length === 0 ? "{}" : `{ ${props.join("; ")} }`;
        return `(props: ${object})${returns}`;
    }
    // A getter, with or without a setter, is read like a property.
    if (node.accessor === "get" || node.accessor === "get-set") {
        return returns;
    }
    // A component, page or layout without props is still a function.
    if (node.params === undefined) {
        return returns === "" ? "" : `()${returns}`;
    }

    const params = node.params.map(
        (param) =>
            `${param.rest === true ? "..." : ""}${param.name}${param.optional === true ? "?" : ""}: ${type(param.type)}`,
    );

    return `(${params.join(", ")})${returns}`;
}
