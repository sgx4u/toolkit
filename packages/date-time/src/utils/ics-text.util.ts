/** The most octets of UTF-8 a content line may hold before it is folded, from RFC 5545 section 3.1. */
const maximumLineOctets = 75;

/** One property of an iCalendar file: its name in capitals, its parameters and its raw value. */
export type IcsLineType = {
    name: string;
    parameters: ReadonlyMap<string, string>;
    value: string;
};

/** A `BEGIN` and `END` pair, with the properties and components directly inside it. */
export type IcsComponentType = {
    name: string;
    lines: IcsLineType[];
    children: IcsComponentType[];
};

/**
 * Reads iCalendar text as its outermost components.
 *
 * Folded lines are joined first. A component that is never closed is left
 * out, except an outermost one, so a file cut short keeps its whole events.
 * A line that is not a property, and an `END` that closes nothing, are
 * passed over.
 */
export function readIcsComponents(text: string): IcsComponentType[] {
    const roots: IcsComponentType[] = [];
    const open: IcsComponentType[] = [];
    const lines = text
        .replace(/^\uFEFF/, "")
        .replace(/(?:\r\n|\r|\n)[ \t]/g, "")
        .split(/\r\n|\r|\n/);
    for (const text of lines) {
        const line = readIcsLine(text);
        if (line === undefined) continue;

        const current = open[open.length - 1];
        const component = line.value.trim().toUpperCase();
        if (line.name === "BEGIN") {
            const started = { name: component, lines: [], children: [] };
            if (current === undefined) roots.push(started);
            open.push(started);
        } else if (line.name !== "END") {
            current?.lines.push(line);
        } else if (current?.name === component) {
            open.pop();
            open[open.length - 1]?.children.push(current);
        }
    }

    return roots;
}

/** Splits a property into its name, parameters and value, at the marks outside quotes. */
function readIcsLine(text: string): IcsLineType | undefined {
    const parts: string[] = [];
    let quoted = false;
    let partStart = 0;
    for (let index = 0; index < text.length; index += 1) {
        const character = text[index];
        if (character === '"') quoted = !quoted;
        if (quoted || (character !== ";" && character !== ":")) continue;

        parts.push(text.slice(partStart, index));
        partStart = index + 1;
        if (character === ":") {
            const [name = "", ...parameters] = parts;

            return {
                name: name.trim().toUpperCase(),
                parameters: new Map(parameters.map(readParameter)),
                value: text.slice(partStart),
            };
        }
    }

    return undefined;
}

/** Splits `NAME=value`, without quotes, and with the RFC 6868 escapes read. */
function readParameter(text: string): [string, string] {
    const equals = text.indexOf("=");
    const name = equals < 0 ? text : text.slice(0, equals);
    const value = equals < 0 ? "" : text.slice(equals + 1);

    return [
        name.toUpperCase(),
        value
            .replaceAll('"', "")
            .replace(/\^[n^']/g, (escape) =>
                escape === "^n" ? "\n" : escape === "^'" ? '"' : "^",
            ),
    ];
}

/** Writes lines with CRLF endings, folded without splitting a character. */
export function writeIcsLines(lines: readonly string[]): string {
    return lines.map((line) => `${foldIcsLine(line)}\r\n`).join("");
}

/** Folds one line. The space that opens a continuation counts as an octet of it. */
function foldIcsLine(line: string): string {
    let folded = "";
    let octets = 0;
    for (const character of line) {
        const size = countOctets(character);
        if (octets + size > maximumLineOctets) {
            folded += "\r\n ";
            octets = 1;
        }

        folded += character;
        octets += size;
    }

    return folded;
}

/** The octets one character takes in UTF-8. */
function countOctets(character: string): number {
    const codePoint = character.codePointAt(0) as number;
    if (codePoint < 0x80) return 1;
    if (codePoint < 0x800) return 2;

    return codePoint < 0x10000 ? 3 : 4;
}

/** Writes a TEXT value. A line break becomes `\n`, so it cannot start a property. */
export function escapeIcsText(text: string): string {
    return withoutControls(text)
        .replace(/[\\;,]/g, String.raw`\$&`)
        .replaceAll("\n", String.raw`\n`);
}

/** Reads a TEXT value. */
export function unescapeIcsText(value: string): string {
    return value.replace(/\\([\s\S])/g, (_, character: string) =>
        character === "n" || character === "N" ? "\n" : character,
    );
}

/** Writes a parameter value, with the RFC 6868 escapes and quoted when it needs it. */
export function escapeIcsParameter(text: string): string {
    const escaped = withoutControls(text)
        .replaceAll("^", "^^")
        .replaceAll("\n", "^n")
        .replaceAll('"', "^'");

    return /[:;,]/.test(escaped) ? `"${escaped}"` : escaped;
}

/** Makes every line break `\n` and removes the other control characters, which RFC 5545 does not allow. */
function withoutControls(text: string): string {
    return text.replace(/\r\n|\r/g, "\n").replace(/[^\P{Cc}\t\n]/gu, "");
}
