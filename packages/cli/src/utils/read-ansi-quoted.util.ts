const simpleEscapes: Record<string, string> = {
    a: "\u0007",
    b: "\b",
    e: "\u001B",
    E: "\u001B",
    f: "\f",
    n: "\n",
    r: "\r",
    t: "\t",
    v: "\v",
    "\\": "\\",
    "'": "'",
    '"': '"',
    "?": "?",
};

const numberEscapeExpression =
    /x\{([0-9A-Fa-f]*)\}?|x([0-9A-Fa-f]{1,2})|([0-7]{1,3})|u([0-9A-Fa-f]{1,4})|U([0-9A-Fa-f]{1,8})/y;

/** One decoded escape: a byte, or text, and where reading goes on. */
type EscapeType = { byte?: number; text?: string; next: number };

/**
 * Reads the body of a `$'...'` quote as bash does, from the character after
 * the opening quote. `next` is the index after the closing quote. Gives
 * `undefined` when the quote is not closed or its bytes are not text.
 */
export function readAnsiQuoted(
    text: string,
    from: number,
): { value: string; next: number } | undefined {
    const close = findClosingQuote(text, from);
    if (close === undefined) return undefined;

    const body = text.slice(from, close);
    const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    let value = "";
    let bytes: number[] = [];
    let index = 0;
    while (index < body.length) {
        const escape = readEscape(body, index);
        if (escape === undefined) return undefined;
        index = escape.next;
        // Bash ends the quoted text at a NUL, and reads on after the quote.
        if (escape.byte === 0 || escape.text === "\u0000") break;
        if (escape.byte !== undefined) {
            bytes.push(escape.byte);
            continue;
        }
        if (bytes.length > 0) {
            const decoded = decodeBytes(decoder, bytes);
            if (decoded === undefined) return undefined;
            value += decoded;
            bytes = [];
        }

        value += escape.text;
    }

    const rest = decodeBytes(decoder, bytes);
    if (rest === undefined) return undefined;

    return { value: value + rest, next: close + 1 };
}

/** The index of the quote that closes the text, skipping escaped characters. */
function findClosingQuote(text: string, from: number): number | undefined {
    for (let index = from; index < text.length; index += 1) {
        const character = text.charAt(index);
        if (character === "'") return index;
        if (character === "\\") index += 1;
    }

    return undefined;
}

/** The character or escape at `index`, or `undefined` when it is not text. */
function readEscape(body: string, index: number): EscapeType | undefined {
    const character = body.charAt(index);
    const letter = body.charAt(index + 1);
    if (character !== "\\" || letter === "") {
        return { text: character, next: index + 1 };
    }
    if (Object.hasOwn(simpleEscapes, letter)) {
        return { text: simpleEscapes[letter]!, next: index + 2 };
    }
    if (letter === "c") return readControlEscape(body, index + 2);

    numberEscapeExpression.lastIndex = index + 1;
    const match = numberEscapeExpression.exec(body);
    // An unknown escape keeps its backslash.
    if (match === null) return { text: "\\", next: index + 1 };
    const next = numberEscapeExpression.lastIndex;
    const [, braced, hexadecimal, octal, short, long] = match;
    if (octal !== undefined) return { byte: parseInt(octal, 8) % 256, next };
    const byte = braced === undefined ? hexadecimal : braced.slice(-2) || "0";
    if (byte !== undefined) return { byte: parseInt(byte, 16), next };
    const codePoint = parseInt((short ?? long)!, 16);
    const isSurrogate = codePoint >= 0xd800 && codePoint <= 0xdfff;
    if (isSurrogate || codePoint > 0x10ffff) return undefined;

    return { text: String.fromCodePoint(codePoint), next };
}

/** The control character of `\c` and the character at `index`. */
function readControlEscape(
    body: string,
    index: number,
): EscapeType | undefined {
    const character = body.charAt(index);
    if (character === "") return { text: "\\c", next: index };
    if (character > "\u007F") return undefined;
    const next = body.startsWith("\\\\", index) ? index + 2 : index + 1;
    if (character === "?") return { byte: 0x7f, next };

    return { byte: character.toUpperCase().charCodeAt(0) % 32, next };
}

/** The text of the UTF-8 `bytes`, or `undefined` when they are not UTF-8. */
function decodeBytes(
    decoder: TextDecoder,
    bytes: number[],
): string | undefined {
    try {
        return decoder.decode(new Uint8Array(bytes));
    } catch {
        return undefined;
    }
}
