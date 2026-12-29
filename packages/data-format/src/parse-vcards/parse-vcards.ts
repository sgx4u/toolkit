import type {
    VcardAddressType,
    VcardType,
    VcardValueType,
} from "../types/vcard.type.js";

/** One line of a card. */
type PropertyType = {
    /** The name in upper case, without a group such as `item1`. */
    name: string;
    /** The parameters: names in upper case with their values. */
    parameters: Map<string, string[]>;
    value: string;
    /** Whether the card is of version 2.1, which escapes less. */
    isOldVersion: boolean;
};

/**
 * Reads the contacts of a vCard (`.vcf`) file.
 *
 * It reads versions 2.1, 3.0 and 4.0, as phones, Google, Outlook and iCloud
 * export them: folded lines, escaped text, quoted-printable text and Base64
 * photos. A card with no `FN` gets its `name` from the parts of the name, the
 * organization or the first email address, and `""` when it has none of them. A
 * folded line of version 2.1 keeps the space it is folded at. A field
 * that is empty or that {@link VcardType} has no place for is left out. Text
 * that holds no card gives `[]`. Nothing throws.
 *
 * @returns The contacts in the order of the text.
 * @example
 * parseVcards("BEGIN:VCARD\nVERSION:3.0\nFN:Ada Lovelace\nN:Lovelace;Ada;;;\nTEL;TYPE=CELL:+44 20 7946 0958\nEND:VCARD")
 * // [{ name: "Ada Lovelace", nameParts: { given: "Ada", family: "Lovelace" }, phones: [{ value: "+44 20 7946 0958", types: ["cell"] }] }]
 * @see {@link formatVcards} Writes contacts as a vCard file.
 */
export function parseVcards(text: string): VcardType[] {
    const cards: VcardType[] = [];
    let card: VcardType | undefined;
    let isOldVersion = false;

    for (const line of listLines(text)) {
        const property = readProperty(line, isOldVersion);
        if (property === undefined) continue;

        const isMark = property.value.trim().toUpperCase() === "VCARD";
        if (property.name === "BEGIN" && isMark) {
            card = { name: "" };
            cards.push(card);
            isOldVersion = false;
        } else if (property.name === "VERSION") {
            isOldVersion = property.value.trim() === "2.1";
        } else if (property.name === "END" && isMark) {
            card = undefined;
        } else if (card !== undefined) {
            addProperty(card, property);
        }
    }
    for (const read of cards) completeName(read);

    return cards;
}

/** The lines of a file, each with the folded parts of it joined. */
function listLines(text: string): string[] {
    const lines: string[][] = [];
    let isEncoded = false;
    let isSoftBreak = false;
    // Version 2.1 folds only at a space, which is part of the text.
    let isOldVersion = false;
    for (const line of text.replace(/^\uFEFF/, "").split(/\r\n?|\n/)) {
        const last = lines.at(-1);
        if (last !== undefined && isSoftBreak) last.push(line);
        else if (last !== undefined && /^[ \t]/.test(line)) {
            last.push(isOldVersion ? line : line.slice(1));
        } else {
            const version = /^(?:[^.:;]*\.)?(BEGIN|VERSION):(.*)/i.exec(line);
            if (version) isOldVersion = version[2]!.trim() === "2.1";
            lines.push([line]);
            isEncoded = /^[^:]*QUOTED-PRINTABLE/i.test(line);
        }

        // Quoted-printable text goes on in the next line after a `=`.
        isSoftBreak = isEncoded && line.endsWith("=");
        if (isSoftBreak) {
            const parts = lines.at(-1)!;
            parts.push(parts.pop()!.slice(0, -1));
        }
    }

    return lines.map((parts) => parts.join(""));
}

/** Reads `group.NAME;PARAMETER=value:value`, or nothing from another line. */
function readProperty(
    line: string,
    isOldVersion: boolean,
): PropertyType | undefined {
    let colon = 0;
    let isQuoted = false;
    while (colon < line.length && (isQuoted || line[colon] !== ":")) {
        if (line[colon] === '"') isQuoted = !isQuoted;
        colon += 1;
    }

    if (colon === line.length) return undefined;

    const [name = "", ...rest] = splitOutsideQuotes(line.slice(0, colon), ";");
    const parameters = new Map<string, string[]>();
    for (const part of rest) {
        const parameter = part.trim();
        const equals = parameter.indexOf("=");
        // Version 2.1 writes a type or an encoding without its name.
        const key =
            equals === -1
                ? /^(?:quoted-printable|base64)$/i.test(parameter)
                    ? "ENCODING"
                    : "TYPE"
                : parameter.slice(0, equals).toUpperCase();
        const values = splitOutsideQuotes(
            parameter.slice(equals + 1).replaceAll('"', ""),
            ",",
        );
        const known = parameters.get(key);
        if (known === undefined) parameters.set(key, values);
        else for (const value of values) known.push(value);
    }

    return {
        name: name.slice(name.lastIndexOf(".") + 1).toUpperCase(),
        parameters,
        value: line.slice(colon + 1),
        isOldVersion,
    };
}

/** Splits at every separator that is not inside double quotes. */
function splitOutsideQuotes(text: string, separator: string): string[] {
    const parts: string[] = [];
    let start = 0;
    let isQuoted = false;
    for (let index = 0; index < text.length; index += 1) {
        if (text[index] === '"') isQuoted = !isQuoted;
        else if (text[index] === separator && !isQuoted) {
            parts.push(text.slice(start, index));
            start = index + 1;
        }
    }

    parts.push(text.slice(start));

    return parts;
}

/** Puts one line in its field of the card. */
function addProperty(card: VcardType, property: PropertyType): void {
    const whole = readText(property, property.value);
    switch (property.name) {
        case "FN":
            card.name ||= whole;
            break;
        case "N":
            setNameParts(card, readParts(property, ";"));
            break;
        case "NICKNAME":
            setText(card, "nickname", whole);
            break;
        case "ORG": {
            const [organization = "", department = ""] = readParts(
                property,
                ";",
            );
            setText(card, "organization", organization);
            setText(card, "department", department);
            break;
        }
        case "TITLE":
            setText(card, "title", whole);
            break;
        case "NOTE":
            setText(card, "note", whole);
            break;
        case "UID":
            setText(card, "id", whole);
            break;
        case "TEL":
            addValue((card.phones ??= []), property, whole);
            break;
        case "EMAIL":
            addValue((card.emails ??= []), property, whole);
            break;
        case "ADR":
            addAddress((card.addresses ??= []), property);
            break;
        case "URL":
            if (whole !== "") (card.urls ??= []).push(whole);
            break;
        case "CATEGORIES": {
            const categories = (card.categories ??= []);
            for (const part of readParts(property, ",")) {
                if (part !== "") categories.push(part);
            }

            break;
        }
        case "BDAY":
            setText(card, "birthday", readBirthday(property));
            break;
        case "PHOTO":
            setText(card, "photo", readPhoto(property));
            break;
    }
}

/** Decodes the escapes of a text, and then its quoted-printable bytes. */
function readText(
    { parameters, isOldVersion }: PropertyType,
    text: string,
): string {
    // Version 2.1 has only `\;`, so the backslashes of a path stay. Some apps
    // escape a comma there too.
    const plain = isOldVersion
        ? text.replaceAll(/\\([;,])/g, "$1")
        : text.replaceAll(/\\([^])/g, (_match, character: string) =>
              character === "n" || character === "N" ? "\n" : character,
          );
    const isEncoded = parameters
        .get("ENCODING")
        ?.some((encoding) => encoding.toUpperCase() === "QUOTED-PRINTABLE");
    const decoded = isEncoded
        ? decodeQuotedPrintable(plain, parameters.get("CHARSET")?.[0])
        : plain;

    return decoded.replaceAll(/\r\n?/g, "\n").trim();
}

/** Sets the parts of `N`: family, given, middle, prefix and suffix. */
function setNameParts(card: VcardType, parts: readonly string[]): void {
    const [family, given, middle, prefix, suffix] = parts;
    const nameParts = pickFilled({ prefix, given, middle, family, suffix });
    if (Object.keys(nameParts).length > 0) card.nameParts ??= nameParts;
}

/** The parts of a value between separators that are not escaped. */
function readParts(property: PropertyType, separator: "," | ";"): string[] {
    const parts: string[] = [];
    let start = 0;
    const { value } = property;
    for (let index = 0; index < value.length; index += 1) {
        if (value[index] === "\\") index += 1;
        else if (value[index] === separator) {
            parts.push(value.slice(start, index));
            start = index + 1;
        }
    }

    parts.push(value.slice(start));

    return parts.map((part) => readText(property, part));
}

/** Sets a text field that has no value yet, unless the text is empty. */
function setText(
    card: VcardType,
    field:
        | "nickname"
        | "organization"
        | "department"
        | "title"
        | "note"
        | "id"
        | "birthday"
        | "photo",
    text: string,
): void {
    if (text !== "") card[field] ??= text;
}

/** Decodes `=C3=A9` in a charset, UTF-8 when it is missing or not known. */
function decodeQuotedPrintable(text: string, charset = "utf-8"): string {
    let decoder: TextDecoder;
    try {
        decoder = new TextDecoder(charset);
    } catch {
        decoder = new TextDecoder();
    }

    // The second byte of a Shift_JIS or Big5 character may be written as an
    // ASCII character, so each stretch of ASCII text is decoded as a whole.
    return text.replaceAll(/[^\u0080-\uFFFF]+/g, (stretch) =>
        decoder.decode(
            Uint8Array.from(stretch.match(/=[\dA-F]{2}|[^]/gi)!, (byte) =>
                byte.length === 1
                    ? byte.charCodeAt(0)
                    : Number.parseInt(byte.slice(1), 16),
            ),
        ),
    );
}

/** The fields that hold some text. */
function pickFilled<Field extends string>(
    fields: Record<Field, string | undefined>,
): { [Key in Field]?: string } {
    return Object.fromEntries(
        Object.entries(fields).filter(([, text]) => Boolean(text)),
    ) as { [Key in Field]?: string };
}

/** Adds a phone number or an email address with its types. */
function addValue(
    values: VcardValueType[],
    property: PropertyType,
    text: string,
): void {
    // Version 4.0 may write either as a URI.
    const value = text.replace(/^(?:tel|mailto):/i, "");
    if (value !== "") values.push({ value, ...readTypes(property) });
}

/** Adds an address with its types, unless it is empty. */
function addAddress(
    addresses: VcardAddressType[],
    property: PropertyType,
): void {
    const [postOfficeBox, unit, street, city, region, postalCode, country] =
        readParts(property, ";");
    const address = pickFilled({
        postOfficeBox,
        unit,
        street,
        city,
        region,
        postalCode,
        country,
    });
    if (Object.keys(address).length > 0) {
        addresses.push({ ...address, ...readTypes(property) });
    }
}

/** What a value is for, and whether it is the one to use first. */
function readTypes({
    parameters,
}: PropertyType): Pick<VcardValueType, "types" | "isPreferred"> {
    const all = (parameters.get("TYPE") ?? []).map((type) =>
        type.trim().toLowerCase(),
    );
    // These two say nothing: every number can be called, every address is one
    // of the internet.
    const types = all.filter(
        (type) => !["", "pref", "voice", "internet"].includes(type),
    );

    return {
        ...(types.length > 0 && { types: [...new Set(types)] }),
        ...((all.includes("pref") || parameters.get("PREF")?.[0] === "1") && {
            isPreferred: true,
        }),
    };
}

/** A birthday as an ISO date, or `""` when it is not a date. */
function readBirthday({ parameters, value }: PropertyType): string {
    const match = /^\s*(\d{4}|--)-?(\d{2})-?(\d{2})(?:T|\s|$)/.exec(value);
    if (!match) return "";

    const [, year = "", month = "", day = ""] = match;
    // Apple writes a year for a birthday without one, and names it.
    const isYearKnown =
        year !== "--" && year !== parameters.get("X-APPLE-OMIT-YEAR")?.[0];

    return `${isYearKnown ? year : "-"}-${month}-${day}`;
}

/** A photo as a URL, or `""` for another value. */
function readPhoto(property: PropertyType): string {
    const { parameters, value } = property;
    const encoding = parameters.get("ENCODING")?.[0]?.toLowerCase();
    if (encoding === "b" || encoding === "base64") {
        const type = parameters.get("TYPE")?.[0]?.toLowerCase() ?? "jpeg";
        const mediaType = type.startsWith("image/") ? type : `image/${type}`;

        return `data:${mediaType};base64,${value.replaceAll(/\s/g, "")}`;
    }

    const url = readText(property, value);

    return /^(?:https?|data):/i.test(url) ? url : "";
}

/** Gives a card without a name one, and drops name parts that add nothing. */
function completeName(card: VcardType): void {
    const { nameParts } = card;
    if (nameParts !== undefined) {
        const { prefix, given, middle, family, suffix } = nameParts;
        card.name ||= [prefix, given, middle, family, suffix]
            .filter(Boolean)
            .join(" ");
        // `formatVcards` writes the whole name as the given name when it has
        // no parts, because some phones read only the parts.
        if (Object.keys(nameParts).length === 1 && given === card.name) {
            delete card.nameParts;
        }
    }

    card.name ||= card.organization ?? card.emails?.[0]?.value ?? "";

    // A list whose lines were all empty is no list.
    for (const field of [
        "phones",
        "emails",
        "addresses",
        "categories",
    ] as const) {
        if (card[field]?.length === 0) delete card[field];
    }
}
