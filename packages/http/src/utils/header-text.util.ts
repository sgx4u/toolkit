import { encodePercent } from "./percent.util.js";

/** The characters of an HTTP token (RFC 9110). */
const tokenPattern = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;

/** Whether `text` is an HTTP token: a name with no space or separator. */
export function isToken(text: string): boolean {
    return tokenPattern.test(text);
}

/** Whether `text` holds a control character other than a tab. */
export function hasControlCharacter(text: string): boolean {
    // eslint-disable-next-line no-control-regex
    return /[\u0000-\u0008\u000A-\u001F\u007F]/.test(text);
}

/**
 * Reads the text of a `q`: 0 to 1 with at most three decimals, such as
 * `0.8`, `.8` or `1.`. Other text gives `undefined`.
 */
export function readQuality(text: string): number | undefined {
    return /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?|\.\d{1,3})$/.test(text)
        ? Number(text)
        : undefined;
}

/**
 * Splits `text` at `separator`, leaving alone a separator inside a quoted
 * string. A quote opens a string only at the start of a part or after `=`
 * or `;`, so a stray quote inside a value does not swallow the rest.
 */
export function splitUnquoted(text: string, separator: string): string[] {
    const parts: string[] = [];
    let start = 0;
    let isQuoted = false;
    let previous = "";
    for (let index = 0; index < text.length; index += 1) {
        const character = text.charAt(index);
        if (isQuoted) {
            if (character === "\\") index += 1;
            else if (character === '"') isQuoted = false;

            continue;
        }
        if (character === separator) {
            parts.push(text.slice(start, index));
            start = index + 1;
            previous = "";
            continue;
        }
        if (character === '"' && ["", "=", ";"].includes(previous)) {
            isQuoted = true;
        }
        if (character !== " " && character !== "\t") previous = character;
    }

    parts.push(text.slice(start));

    return parts;
}

/** Removes the quotes and `\` escapes of a quoted string. */
export function unquote(value: string): string {
    if (value.length < 2 || !value.startsWith('"') || !value.endsWith('"')) {
        return value;
    }

    return value.slice(1, -1).replace(/\\([\s\S])/g, "$1");
}

/** Writes `value` as a quoted string. */
export function quoteText(value: string): string {
    return `"${value.replace(/["\\]/g, "\\$&")}"`;
}

/**
 * Reads `name=value` parts as parameters. Names are lowercased, quoted values
 * are unquoted, the first of a repeated name is kept, and a part with no `=`
 * or with a name that is not a token is left out.
 */
export function readParameters(
    parts: readonly string[],
): Record<string, string> {
    const parameters = new Map<string, string>();
    for (const part of parts) {
        const equals = part.indexOf("=");
        if (equals === -1) continue;
        const name = part.slice(0, equals).trim().toLowerCase();
        if (!isToken(name) || parameters.has(name)) continue;
        parameters.set(name, unquote(part.slice(equals + 1).trim()));
    }

    return Object.fromEntries(parameters);
}

/**
 * Decodes an RFC 8187 `charset'language'value`, or returns `undefined` when
 * the form, the charset or the encoding is bad.
 */
export function decodeExtendedText(value: string): string | undefined {
    const match = /^([^']+)'[^']*'([^\u0080-\uFFFF]*)$/.exec(value);
    if (match === null) return undefined;
    const encoded = match[2]!;
    if (/%(?![0-9A-Fa-f]{2})/.test(encoded)) return undefined;

    const bytes: number[] = [];
    for (let index = 0; index < encoded.length; index += 1) {
        if (encoded.charAt(index) === "%") {
            bytes.push(
                Number.parseInt(encoded.slice(index + 1, index + 3), 16),
            );
            index += 2;
        } else {
            bytes.push(encoded.charCodeAt(index));
        }
    }

    try {
        return new TextDecoder(match[1], { fatal: true }).decode(
            Uint8Array.from(bytes),
        );
    } catch {
        return undefined;
    }
}

/** Writes `value` as an RFC 8187 `UTF-8''value`. */
export function encodeExtendedText(value: string): string {
    const encoded = encodePercent(value).replace(
        /['()*]/g,
        (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
    );

    return `UTF-8''${encoded}`;
}
