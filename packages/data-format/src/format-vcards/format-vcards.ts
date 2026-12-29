import type {
    VcardAddressType,
    VcardType,
    VcardValueType,
} from "../types/vcard.type.js";

/**
 * Writes contacts as a vCard (`.vcf`) file, for a download or a QR code.
 *
 * It writes version 3.0, which phones, Google, Outlook and iCloud import, with
 * CRLF line ends and lines folded at 75 bytes. An empty field is left out, and
 * so is a `birthday` or a `photo` of another form than {@link VcardType} says.
 * In a type only letters, digits and `-` are kept. Without `nameParts` the
 * whole name is also written as the given name, because some phones read only
 * the parts. Nothing throws and no input is mutated.
 *
 * @returns The text of the file, `""` for an empty list.
 * @example
 * formatVcards([{ name: "Ada Lovelace", emails: [{ value: "ada@example.com", types: ["work"] }] }])
 * // "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ada Lovelace\r\nN:;Ada Lovelace;;;\r\nEMAIL;TYPE=work:ada@example.com\r\nEND:VCARD\r\n"
 * @see {@link parseVcards} Reads a vCard file.
 */
export function formatVcards(contacts: readonly VcardType[]): string {
    return contacts
        .flatMap(listCardLines)
        .map((line) => `${foldLine(line)}\r\n`)
        .join("");
}

/** The lines of one card, not folded. */
function listCardLines(contact: VcardType): string[] {
    const { nameParts = { given: contact.name } } = contact;

    return [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `FN:${escapeText(contact.name)}`,
        `N:${writeParts([
            nameParts.family,
            nameParts.given,
            nameParts.middle,
            nameParts.prefix,
            nameParts.suffix,
        ])}`,
        ...writeLine("NICKNAME", contact.nickname),
        ...(contact.organization || contact.department
            ? [
                  `ORG:${writeParts([contact.organization, ...(contact.department ? [contact.department] : [])])}`,
              ]
            : []),
        ...writeLine("TITLE", contact.title),
        ...(contact.phones ?? []).flatMap((phone) => writeValue("TEL", phone)),
        ...(contact.emails ?? []).flatMap((email) =>
            writeValue("EMAIL", email),
        ),
        ...(contact.addresses ?? []).flatMap((address) =>
            writeAddress(address),
        ),
        ...(contact.urls ?? []).flatMap((url) => writeUrl(url)),
        ...writeBirthday(contact.birthday),
        ...writePhoto(contact.photo),
        ...writeCategories(contact.categories),
        ...writeLine("NOTE", contact.note),
        ...writeLine("UID", contact.id),
        "END:VCARD",
    ];
}

/** Escapes the characters that end or split a value. */
function escapeText(text: string): string {
    return text
        .replaceAll(/[\\,;]/g, String.raw`\$&`)
        .replaceAll(/\r\n?|\n/g, String.raw`\n`);
}

/** Writes the parts of a structured value. */
function writeParts(parts: readonly (string | undefined)[]): string {
    return parts.map((part) => escapeText(part ?? "")).join(";");
}

/** Writes one text, or no line when it is empty. */
function writeLine(name: string, text: string | undefined): string[] {
    return text ? [`${name}:${escapeText(text)}`] : [];
}

/** Writes a phone number or an email address, or no line when it is empty. */
function writeValue(name: string, item: VcardValueType): string[] {
    return item.value === ""
        ? []
        : [`${name}${writeTypes(item)}:${escapeText(item.value)}`];
}

/** Writes an address, or no line when all its parts are empty. */
function writeAddress(address: VcardAddressType): string[] {
    const parts = [
        address.postOfficeBox,
        address.unit,
        address.street,
        address.city,
        address.region,
        address.postalCode,
        address.country,
    ];

    return parts.some(Boolean)
        ? [`ADR${writeTypes(address)}:${writeParts(parts)}`]
        : [];
}

/**
 * Writes a web address, or no line when it is empty. A URL is not text, so
 * its commas and semicolons stay as they are.
 */
function writeUrl(url: string): string[] {
    const line = url.replaceAll(/[\r\n]/g, "").replaceAll("\\", "\\\\");

    return line === "" ? [] : [`URL:${line}`];
}

/** Writes a birthday that has the form of one. */
function writeBirthday(birthday = ""): string[] {
    return /^(?:\d{4}|-)-\d{2}-\d{2}$/.test(birthday)
        ? [`BDAY:${birthday}`]
        : [];
}

/** Writes a photo from a web address or a Base64 `data:` URL. */
function writePhoto(photo = ""): string[] {
    const [, type, data] =
        /^data:image\/([\w.+-]+);base64,([\d+/=A-Za-z]+)$/i.exec(photo) ?? [];
    if (type !== undefined && data !== undefined) {
        return [`PHOTO;ENCODING=b;TYPE=${type.toUpperCase()}:${data}`];
    }

    return /^https?:\S+$/i.test(photo)
        ? [`PHOTO;VALUE=uri:${photo.replaceAll("\\", "\\\\")}`]
        : [];
}

/** Writes the categories that hold text, or no line when none does. */
function writeCategories(categories: readonly string[] = []): string[] {
    const names = categories.filter((name) => name !== "").map(escapeText);

    return names.length === 0 ? [] : [`CATEGORIES:${names.join(",")}`];
}

/** Writes the types of a value as a parameter. */
function writeTypes({
    types = [],
    isPreferred,
}: Pick<VcardValueType, "types" | "isPreferred">): string {
    const names = [...types, ...(isPreferred ? ["pref"] : [])]
        .map((type) => type.replaceAll(/[^\dA-Za-z-]/g, ""))
        .filter((type) => type !== "");

    return names.length === 0 ? "" : `;TYPE=${names.join(",")}`;
}

/** Breaks a line after at most 75 bytes, never inside a character. */
function foldLine(line: string): string {
    if (line.length <= 25) return line;

    const parts: string[] = [];
    let part = "";
    let size = 0;
    for (const character of line) {
        const code = character.codePointAt(0)!;
        const bytes =
            code < 0x80 ? 1 : code < 0x8_00 ? 2 : code < 0x1_00_00 ? 3 : 4;
        // The space that starts a folded line counts too.
        if (size + bytes > (parts.length === 0 ? 75 : 74)) {
            parts.push(part);
            part = "";
            size = 0;
        }

        part += character;
        size += bytes;
    }

    parts.push(part);

    return parts.join("\r\n ");
}
