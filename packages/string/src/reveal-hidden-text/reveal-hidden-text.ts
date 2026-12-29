import { findHiddenCharacters } from "../find-hidden-characters/find-hidden-characters.js";

/**
 * Reads the text smuggled into a text as invisible tag characters or
 * variation selectors.
 *
 * Both show nothing, so a prompt or a paste can carry instructions a person
 * never sees. Tag characters repeat ASCII. Variation selectors stand for
 * bytes, read as UTF-8: U+FE00 to U+FE0F are 0 to 15, and U+E0100 to U+E01EF
 * are 16 to 255. All that is found is joined in text order, also across the
 * visible text between it.
 *
 * Variation selectors are read only when two or more stand together, so the
 * single one of an emoji or a Chinese character is not text, and neither is one
 * selector after each visible character. A group that is not valid UTF-8 is
 * skipped, and control characters other than tab, line feed and carriage return
 * are left out. The flags of England, Scotland and Wales are not read. It
 * returns `undefined` when there is no hidden text. Treat the result as
 * untrusted text.
 *
 * @example
 * revealHiddenText("Hi\u{E0072}\u{E0075}\u{E006E}"); // "run"
 * revealHiddenText("\u{1F600}\u{E0162}\u{E0165}\u{E015E}"); // "run"
 * revealHiddenText("Hi \u2764\uFE0F"); // undefined
 * @see {@link findHiddenCharacters}
 */
export function revealHiddenText(text: string): string | undefined {
    const found = findHiddenCharacters({
        text,
        kinds: ["tag", "variation-selector"],
    });
    let hidden = "";
    let bytes: number[] = [];
    let end = 0;

    for (const { kind, index, length, codePoint } of found) {
        if (index !== end || kind === "tag") {
            hidden += decodeBytes(bytes);
            bytes = [];
        }

        end = index + length;

        if (kind === "tag") {
            hidden += readTag(codePoint);
            continue;
        }

        const byte = readSelector(codePoint);
        if (byte === undefined) continue;
        // The first selector of a group is not listed when it may belong to the
        // character before it.
        if (bytes.length === 0) bytes.push(...readSelectorBefore(text, index));
        bytes.push(byte);
    }

    hidden += decodeBytes(bytes);

    return hidden === "" ? undefined : hidden;
}

/** Reads a group of selector bytes as text, or `""` when it holds none. */
function decodeBytes(bytes: number[]): string {
    if (bytes.length < 2) return "";

    try {
        return new TextDecoder("utf-8", { fatal: true })
            .decode(new Uint8Array(bytes))
            .replace(/(?![\t\n\r])\p{Cc}/gu, "");
    } catch {
        return "";
    }
}

/** Reads the printable ASCII a tag character repeats, or `""`. */
function readTag(codePoint: number): string {
    const code = codePoint - 0xe0000;

    return code >= 0x20 && code <= 0x7e ? String.fromCharCode(code) : "";
}

/** Reads the byte a variation selector stands for, if it stands for one. */
function readSelector(codePoint: number): number | undefined {
    if (codePoint >= 0xfe00 && codePoint <= 0xfe0f) return codePoint - 0xfe00;
    if (codePoint >= 0xe0100 && codePoint <= 0xe01ef)
        return codePoint - 0xe0100 + 16;

    return undefined;
}

/** Reads the byte of the variation selector that ends just before `index`. */
function readSelectorBefore(text: string, index: number): number[] {
    // A selector takes one or two code units.
    const last = [...text.slice(Math.max(0, index - 2), index)].at(-1);
    const byte = readSelector(last?.codePointAt(0) ?? 0);

    return byte === undefined ? [] : [byte];
}
