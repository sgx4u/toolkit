import { maximumDepth } from "../constants/limit.constant.js";
import type {
    MessageBranchType,
    MessageNodeType,
} from "../types/message-node.type.js";
import { readDateSkeleton } from "./date-skeleton.util.js";
import { readNumberSkeleton } from "./number-skeleton.util.js";

/** What reading a message gives, with where its literal text stands. */
export type ReadMessageResultType =
    | {
          success: true;
          nodes: MessageNodeType[];
          /** Start and end of each run of literal text, quotes included. */
          textRanges: [number, number][];
      }
    | { success: false; reason: string; index: number };

/** Where the reader is. */
type ReaderType = {
    message: string;
    position: number;
    textRanges: [number, number][];
};

/** What surrounds the part that is being read. */
type PlaceType = {
    depth: number;
    isInPlural: boolean;
    isInBranch: boolean;
    isInTag: boolean;
};

/** Stops the reading with a reason and the index it belongs to. */
class MessageSyntaxError extends Error {
    constructor(
        reason: string,
        readonly index: number,
    ) {
        super(reason);
    }
}

const whiteSpace = /\p{Pattern_White_Space}*/uy;
const identifier = /[^\p{Pattern_Syntax}\p{Pattern_White_Space}]+/uy;
const tagName = /[A-Za-z][-._\p{L}\p{M}\p{N}]*/uy;
const exactKey = /=[+-]?\d+(?:\.\d+)?/y;
const plainText = /[^'{}#<]+/y;
const argumentNumber = /^(?:0|[1-9]\d*)$/;
const styleNames = ["short", "medium", "long", "full"] as const;

/** Reads a whole message into nodes, or says why it cannot. */
export function readMessage(message: string): ReadMessageResultType {
    const reader: ReaderType = { message, position: 0, textRanges: [] };

    try {
        const nodes = readSequence(reader, {
            depth: 0,
            isInPlural: false,
            isInBranch: false,
            isInTag: false,
        });
        return { success: true, nodes, textRanges: reader.textRanges };
    } catch (error) {
        if (!(error instanceof MessageSyntaxError)) throw error;
        return { success: false, reason: error.message, index: error.index };
    }
}

/** Reads nodes up to the end, or to what closes the branch or tag around them. */
function readSequence(reader: ReaderType, place: PlaceType): MessageNodeType[] {
    const { message } = reader;
    const nodes: MessageNodeType[] = [];
    let text = "";

    while (reader.position < message.length) {
        const start = reader.position;
        const character = message[start]!;
        const next = message[start + 1] ?? "";

        if (character === "}" && place.isInBranch) break;

        if (character === "{") {
            flush();
            nodes.push(readArgument(reader, place));
        } else if (character === "#" && place.isInPlural) {
            flush();
            nodes.push({ type: "count" });
            reader.position++;
        } else if (character === "<" && isAsciiLetter(next)) {
            flush();
            nodes.push(readTag(reader, place));
        } else if (
            character === "<" &&
            next === "/" &&
            isAsciiLetter(message[start + 2] ?? "")
        ) {
            if (place.isInTag) break;
            throw new MessageSyntaxError(
                "The closing tag has no opening tag.",
                start,
            );
        } else {
            text += readText(reader, place);
            reader.textRanges.push([start, reader.position]);
        }
    }

    flush();

    return nodes;

    /** Adds the text read so far as one node. */
    function flush(): void {
        if (text !== "") nodes.push({ type: "text", text });
        text = "";
    }
}

/** Reads one argument from its `{` to its `}`. */
function readArgument(reader: ReaderType, place: PlaceType): MessageNodeType {
    const open = reader.position;
    reader.position++;
    skipWhiteSpace(reader);
    const name = match(reader, identifier);

    if (name === "") {
        failIfEnded(reader, open);
        throw new MessageSyntaxError(
            reader.message[reader.position] === "}"
                ? "The argument has no name."
                : "The argument name is not valid.",
            reader.position,
        );
    }

    if (/^\d/.test(name) && !argumentNumber.test(name)) {
        throw new MessageSyntaxError(
            "The argument name is not valid.",
            reader.position - name.length,
        );
    }

    if (readSeparator(reader, open) === "}") {
        return { type: "argument", name };
    }

    skipWhiteSpace(reader);
    const typeIndex = reader.position;
    const type = match(reader, identifier);

    switch (type) {
        case "number":
        case "date":
        case "time":
            return readSimple(reader, open, name, type);
        case "select":
        case "plural":
        case "selectordinal":
            return readChoice(reader, place, open, name, type);
        default:
            failIfEnded(reader, open);
            throw new MessageSyntaxError(
                type === ""
                    ? "The argument type is missing."
                    : `The argument type "${shorten(type)}" is not supported.`,
                typeIndex,
            );
    }
}

/** Moves past white space, as the Unicode pattern syntax defines it. */
function skipWhiteSpace(reader: ReaderType): void {
    match(reader, whiteSpace);
}

/** Takes what a sticky expression matches here, or `""`. */
function match(reader: ReaderType, expression: RegExp): string {
    expression.lastIndex = reader.position;
    const found = expression.exec(reader.message)?.[0] ?? "";
    reader.position += found.length;

    return found;
}

/** Stops when the message ends inside an argument. */
function failIfEnded(reader: ReaderType, open: number): void {
    if (reader.position >= reader.message.length) {
        throw new MessageSyntaxError("The argument is not closed.", open);
    }
}

/** Reads the style of a `number`, `date` or `time` argument. */
function readSimple(
    reader: ReaderType,
    open: number,
    name: string,
    type: "number" | "date" | "time",
): MessageNodeType {
    let style: string | undefined;
    let styleIndex = reader.position;

    if (readSeparator(reader, open) === ",") {
        skipWhiteSpace(reader);
        styleIndex = reader.position;
        style = readStyle(reader, open);
    }

    if (type === "number") {
        const read = readNumberStyle(style);
        if (typeof read === "string") {
            throw new MessageSyntaxError(read, styleIndex);
        }

        return { type, name, ...read };
    }

    const read = readDateStyle(type, style);
    if (typeof read === "string") {
        throw new MessageSyntaxError(read, styleIndex);
    }

    return { type, name, options: read };
}

/** Takes the style text up to the `}` of its argument, and that `}`. */
function readStyle(reader: ReaderType, open: number): string {
    const start = reader.position;
    // No style that is read holds a quote or a brace, so the first `}` ends it.
    const end = reader.message.indexOf("}", start);
    if (end === -1) {
        throw new MessageSyntaxError("The argument is not closed.", open);
    }

    reader.position = end + 1;
    const style = reader.message.slice(start, end).trim();
    if (style !== "") return style;
    throw new MessageSyntaxError("The style is empty.", start);
}

/** Turns a number style into `Intl` options and a scale, or a reason. */
function readNumberStyle(
    style: string | undefined,
): { options: Intl.NumberFormatOptions; scale: number } | string {
    if (style === undefined) return { options: {}, scale: 1 };
    if (style === "integer") {
        return { options: { maximumFractionDigits: 0 }, scale: 1 };
    }
    if (style === "percent") {
        return { options: { style: "percent" }, scale: 1 };
    }
    if (style.startsWith("::")) return readNumberSkeleton(style.slice(2));
    if (style === "currency") {
        return 'The number style "currency" names no currency; write it as ::currency/EUR.';
    }

    return `The number style "${shorten(style)}" is not supported.`;
}

/** Turns a date or time style into `Intl` options, or a reason. */
function readDateStyle(
    type: "date" | "time",
    style = "medium",
): Intl.DateTimeFormatOptions | string {
    const named = styleNames.find((name) => name === style);
    if (named !== undefined) {
        return type === "date" ? { dateStyle: named } : { timeStyle: named };
    }
    if (style.startsWith("::")) return readDateSkeleton(style.slice(2));

    return `The ${type} style "${shorten(style)}" is not supported; use short, medium, long, full or a ::skeleton.`;
}

/** Reads the branches of a `plural`, `selectordinal` or `select`. */
function readChoice(
    reader: ReaderType,
    place: PlaceType,
    open: number,
    name: string,
    type: "select" | "plural" | "selectordinal",
): MessageNodeType {
    const isPlural = type !== "select";
    if (readSeparator(reader, open) !== ",") {
        throw new MessageSyntaxError(`A ${type} needs branches.`, open);
    }

    skipWhiteSpace(reader);
    const offset = isPlural ? readOffset(reader) : 0;
    const branches: MessageBranchType[] = [];
    const keys = new Set<string>();

    for (;;) {
        skipWhiteSpace(reader);
        failIfEnded(reader, open);
        if (reader.message[reader.position] === "}") break;
        branches.push(readBranch(reader, place, open, isPlural, keys));
    }

    reader.position++;

    if (!keys.has("other")) {
        throw new MessageSyntaxError(
            `The ${type} has no "other" branch.`,
            open,
        );
    }

    return type === "select"
        ? { type, name, branches }
        : {
              type: "plural",
              name,
              isOrdinal: type === "selectordinal",
              offset,
              branches,
          };
}

/** Reads `offset:n` when it is there. */
function readOffset(reader: ReaderType): number {
    if (!reader.message.startsWith("offset:", reader.position)) return 0;
    reader.position += "offset:".length;
    skipWhiteSpace(reader);
    const index = reader.position;
    const digits = match(reader, /[+-]?\d+/y);
    if (digits === "") {
        throw new MessageSyntaxError(
            "The offset is not a whole number.",
            index,
        );
    }

    return Number(digits);
}

/** Reads one key and its message. */
function readBranch(
    reader: ReaderType,
    place: PlaceType,
    open: number,
    isPlural: boolean,
    keys: Set<string>,
): MessageBranchType {
    const keyIndex = reader.position;
    const key =
        (isPlural ? match(reader, exactKey) : "") || match(reader, identifier);
    if (key === "") {
        throw new MessageSyntaxError("The branch key is not valid.", keyIndex);
    }

    const identity = key.startsWith("=") ? `=${Number(key.slice(1))}` : key;
    if (keys.has(identity)) {
        throw new MessageSyntaxError(
            `The branch "${shorten(key)}" is there twice.`,
            keyIndex,
        );
    }

    keys.add(identity);

    skipWhiteSpace(reader);
    failIfEnded(reader, open);
    const brace = reader.position;
    if (reader.message[brace] !== "{") {
        throw new MessageSyntaxError(
            "A branch key must be followed by {.",
            brace,
        );
    }

    failIfTooDeep(place, brace);
    reader.position++;
    const nodes = readSequence(reader, {
        depth: place.depth + 1,
        isInPlural: isPlural,
        isInBranch: true,
        isInTag: false,
    });
    if (reader.message[reader.position] !== "}") {
        throw new MessageSyntaxError("The branch is not closed.", brace);
    }

    reader.position++;

    return { key, nodes };
}

/** Tells whether a character can start a tag name. */
function isAsciiLetter(character: string): boolean {
    return /^[A-Za-z]/.test(character);
}

/** Reads one tag from its `<` to the end of its closing tag. */
function readTag(reader: ReaderType, place: PlaceType): MessageNodeType {
    const open = reader.position;
    failIfTooDeep(place, open);
    reader.position++;
    const name = match(reader, tagName);
    skipWhiteSpace(reader);

    if (reader.message.startsWith("/>", reader.position)) {
        reader.position += 2;
        return { type: "tag", name, children: [] };
    }
    if (reader.message[reader.position] !== ">") {
        throw new MessageSyntaxError(
            reader.position < reader.message.length
                ? "A tag takes no attributes and ends with >."
                : "The tag is not closed.",
            open,
        );
    }

    reader.position++;
    const children = readSequence(reader, {
        ...place,
        depth: place.depth + 1,
        isInTag: true,
    });
    readClosingTag(reader, open, name);

    return { type: "tag", name, children };
}

/** Takes the `</name>` that ends a tag. */
function readClosingTag(reader: ReaderType, open: number, name: string): void {
    if (!reader.message.startsWith("</", reader.position)) {
        throw new MessageSyntaxError("The tag is not closed.", open);
    }

    const index = reader.position;
    reader.position += 2;
    const closing = match(reader, tagName);
    skipWhiteSpace(reader);
    if (closing !== name || reader.message[reader.position] !== ">") {
        throw new MessageSyntaxError(
            `The closing tag does not match <${shorten(name)}>.`,
            index,
        );
    }

    reader.position++;
}

/** Takes the next run of literal text and says what it stands for. */
function readText(reader: ReaderType, place: PlaceType): string {
    if (reader.message[reader.position] === "'") {
        return readApostrophe(reader, place);
    }

    const run = match(reader, plainText);
    if (run !== "") return run;

    return reader.message[reader.position++]!;
}

/** Reads `''`, a quoted stretch, or an apostrophe that is only itself. */
function readApostrophe(reader: ReaderType, place: PlaceType): string {
    const { message } = reader;
    const next = message[reader.position + 1];
    reader.position++;

    if (next === "'") {
        reader.position++;
        return "'";
    }

    const isQuoting =
        next === "{" ||
        next === "}" ||
        next === "<" ||
        next === ">" ||
        (next === "#" && place.isInPlural);
    if (!isQuoting) return "'";

    let text = "";
    for (;;) {
        const end = message.indexOf("'", reader.position);
        if (end === -1) {
            text += message.slice(reader.position);
            reader.position = message.length;
            return text;
        }

        text += message.slice(reader.position, end);
        reader.position = end + 1;
        if (message[reader.position] !== "'") return text;
        text += "'";
        reader.position++;
    }
}

/** Takes the `,` or `}` that follows a name or a type. */
function readSeparator(reader: ReaderType, open: number): "," | "}" {
    skipWhiteSpace(reader);
    failIfEnded(reader, open);
    const character = reader.message[reader.position];
    if (character !== "," && character !== "}") {
        throw new MessageSyntaxError(
            "Expected , or } in the argument.",
            reader.position,
        );
    }

    reader.position++;

    return character;
}

/** Stops before a branch or tag that would pass the depth limit. */
function failIfTooDeep(place: PlaceType, index: number): void {
    if (place.depth >= maximumDepth) {
        throw new MessageSyntaxError(
            `The message is nested more than ${maximumDepth} levels deep.`,
            index,
        );
    }
}

/** Cuts a piece of the message that a reason quotes. */
function shorten(text: string): string {
    return text.length > 40 ? `${text.slice(0, 40)}…` : text;
}
