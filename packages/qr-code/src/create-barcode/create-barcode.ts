import { assertBarcodeFormat } from "../utils/barcode-format.util.js";
import type {
    BarcodeFormatType,
    BarcodeType,
    CreateBarcodeArgumentsType,
} from "./create-barcode.type.js";

/** How many digits each number has, the check digit included. */
const digitCounts: Partial<Record<BarcodeFormatType, number>> = {
    ean13: 13,
    ean8: 8,
    upca: 12,
    itf14: 14,
};

const encoders: Record<BarcodeFormatType, (text: string) => string> = {
    code128: encodeCode128,
    code39: encodeCode39,
    ean13: encodeEan13,
    ean8: encodeEan8,
    // UPC-A is the EAN-13 of the number with a 0 before it.
    upca: (digits) => encodeEan13(`0${digits}`),
    itf14: encodeInterleaved,
};

/**
 * Makes a barcode for a text or a number, as one row of dark and light
 * modules.
 *
 * Code 128 switches between its three character sets where that makes it
 * shortest; its shift symbol is not used. A check digit that is missing is
 * added to the number of a product or a carton, and a wrong one is refused. A
 * long text makes a barcode too wide to scan, so keep one below 40 characters
 * or use a QR code. Many scanners read `$`, `/`, `+` or `%` before a letter in
 * Code 39 as another character, so use Code 128 for such a text.
 *
 * @returns `undefined` when the format cannot hold the text: a character it
 * does not have, a number of another length, a wrong check digit or no text.
 * @throws {RangeError} When `format` is not one of the six kinds.
 * @example
 * createBarcode({ text: "400638133393", format: "ean13" })?.text // "4006381333931"
 * createBarcode({ text: "4006381333932", format: "ean13" }) // undefined
 * createBarcode("ORDER-1042")?.modules.length // 134
 * @see {@link formatBarcodeSvg} Draws it as a picture.
 * @see {@link createQrCode} Holds more text.
 */
export function createBarcode(
    input: string | CreateBarcodeArgumentsType,
): BarcodeType | undefined {
    const { text, format = "code128" }: CreateBarcodeArgumentsType =
        typeof input === "string" ? { text: input } : input;
    assertBarcodeFormat("createBarcode", format);

    const content = readContent(text, format);
    if (content === undefined) return undefined;

    return {
        format,
        text: content,
        modules: toModules(encoders[format](content)),
    };
}

/** The text a scanner will read, or `undefined` when it does not fit. */
function readContent(
    text: string,
    format: BarcodeFormatType,
): string | undefined {
    const count = digitCounts[format];
    if (count === undefined) {
        const allowed =
            format === "code39"
                ? /^[\dA-Z\-. $/+%]+$/
                : // eslint-disable-next-line no-control-regex -- Code 128 holds all of ASCII.
                  /^[\u0000-\u007F]+$/;

        return allowed.test(text) ? text : undefined;
    }
    if (!/^\d+$/.test(text)) return undefined;
    const digits = text.slice(0, count - 1);
    if (digits.length < count - 1) return undefined;
    const full = digits + getCheckDigit(digits);

    return text === digits || text === full ? full : undefined;
}

/** The GS1 check digit: weights 3 and 1, from the right. */
function getCheckDigit(digits: string): number {
    let sum = 0;
    for (let index = 0; index < digits.length; index += 1) {
        const weight = (digits.length - index) % 2 === 1 ? 3 : 1;
        sum += Number(digits[index]) * weight;
    }

    return (10 - (sum % 10)) % 10;
}

/** Reads the widths of bars and gaps, a bar first. */
function toModules(widths: string): boolean[] {
    const modules: boolean[] = [];
    for (let index = 0; index < widths.length; index += 1) {
        for (let count = Number(widths[index]); count > 0; count -= 1) {
            modules.push(index % 2 === 0);
        }
    }

    return modules;
}

// ISO/IEC 15417: the widths of the symbols 0 to 105, six digits each.
const code128Widths =
    "212222222122222221121223121322131222122213122312132212221213" +
    "221312231212112232122132122231113222123122123221223211221132" +
    "221231213212223112312131311222321122321221312212322112322211" +
    "212123212321232121111323131123131321112313132113132311211313" +
    "231113231311112133112331132131113123113321133121313121211331" +
    "231131213113213311213131311123311321331121312113312311332111" +
    "314111221411431111111224111422121124121421141122141221112214" +
    "112412122114122411142112142211241211221114413111241112134111" +
    "111242121142121241114212124112124211411212421112421211212141" +
    "214121412121111143111341131141114113114311411113411311113141" +
    "114131311141411131211412211214211232";
const code128Stop = "2331112";

/** The character sets of Code 128: their start symbol and switch symbol. */
const code128Sets = [
    { start: 103, code: 101 },
    { start: 104, code: 100 },
    { start: 105, code: 99 },
];

/** Writes ASCII text in the fewest symbols of sets A, B and C, with no shift. */
function encodeCode128(text: string): string {
    const symbols = pickCode128Symbols(text);
    let sum = symbols[0]!;
    for (let index = 1; index < symbols.length; index += 1) {
        sum += symbols[index]! * index;
    }

    return (
        [...symbols, sum % 103]
            .map((symbol) => code128Widths.slice(symbol * 6, symbol * 6 + 6))
            .join("") + code128Stop
    );
}

/**
 * The symbols of a text. Counting back from its end gives, for each place and
 * set, how many symbols the rest needs, so the walk forward takes the shortest
 * way.
 */
function pickCode128Symbols(text: string): number[] {
    const { length } = text;
    /** The symbols from a place on, when its character is written in a set. */
    const costs: number[][] = Array.from({ length: length + 1 }, () => [
        0, 0, 0,
    ]);
    for (let index = length - 1; index >= 0; index -= 1) {
        costs[index] = [0, 1, 2].map((set) => {
            if (readCode128Symbol(text, index, set) === undefined) {
                return Number.POSITIVE_INFINITY;
            }

            const next = costs[index + (set === 2 ? 2 : 1)]!;

            // The rest goes on in this set, or in the best one after a switch.
            return 1 + Math.min(next[set]!, Math.min(...next) + 1);
        });
    }

    const first = costs[0]!;
    let set = first.indexOf(Math.min(...first));
    const symbols = [code128Sets[set]!.start];
    for (let index = 0; index < length; index += set === 2 ? 2 : 1) {
        const current = costs[index]!;
        const best = Math.min(...current);
        if (current[set]! > best + 1) {
            set = current.indexOf(best);
            symbols.push(code128Sets[set]!.code);
        }

        symbols.push(readCode128Symbol(text, index, set)!);
    }

    return symbols;
}

/** The symbol of the text at `index` in a set, when the set has it. */
function readCode128Symbol(
    text: string,
    index: number,
    set: number,
): number | undefined {
    if (set === 2) {
        const pair = text.slice(index, index + 2);

        return /^\d\d$/.test(pair) ? Number(pair) : undefined;
    }

    const code = text.charCodeAt(index);
    // Set A has the control characters where set B has the small letters.
    if (set === 0) {
        if (code >= 96) return undefined;

        return code < 32 ? code + 64 : code - 32;
    }

    return code >= 32 ? code - 32 : undefined;
}

const code39Characters = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*";
/** ISO/IEC 16388: a bit for each bar and gap, 1 for a wide one. */
const code39Codes = [
    0x034, 0x121, 0x061, 0x160, 0x031, 0x130, 0x070, 0x025, 0x124, 0x064, 0x109,
    0x049, 0x148, 0x019, 0x118, 0x058, 0x00d, 0x10c, 0x04c, 0x01c, 0x103, 0x043,
    0x142, 0x013, 0x112, 0x052, 0x007, 0x106, 0x046, 0x016, 0x181, 0x0c1, 0x1c0,
    0x091, 0x190, 0x0d0, 0x085, 0x184, 0x0c4, 0x0a8, 0x0a2, 0x08a, 0x02a, 0x094,
];

/** Writes Code 39 between two `*`, with wide bars of three modules. */
function encodeCode39(text: string): string {
    return Array.from(`*${text}*`, (character) =>
        code39Codes[code39Characters.indexOf(character)]!.toString(2)
            .padStart(9, "0")
            .replaceAll("1", "3")
            .replaceAll("0", "1"),
    ).join("1");
}

/** The widths of a digit in EAN: gap, bar, gap, bar. */
const eanWidths = [
    "3211",
    "2221",
    "2122",
    "1411",
    "1132",
    "1231",
    "1114",
    "1312",
    "1213",
    "3112",
];
/** Which of the six digits on the left are mirrored, by the first digit. */
const eanParities = [
    "000000",
    "001011",
    "001101",
    "001110",
    "010011",
    "011001",
    "011100",
    "010101",
    "010110",
    "011010",
];

/** Writes 13 digits: the first one shows in how the next six are written. */
function encodeEan13(digits: string): string {
    const parity = eanParities[Number(digits[0])]!;

    return writeEan(digits.slice(1, 7), digits.slice(7), parity);
}

/** Writes 8 digits. */
function encodeEan8(digits: string): string {
    return writeEan(digits.slice(0, 4), digits.slice(4), "0000");
}

/** Writes both halves between the guard bars. */
function writeEan(left: string, right: string, parity: string): string {
    const leftWidths = Array.from(left, (digit, index) => {
        const widths = eanWidths[Number(digit)]!;

        return parity[index] === "1"
            ? Array.from(widths).reverse().join("")
            : widths;
    });
    const rightWidths = Array.from(right, (digit) => eanWidths[Number(digit)]!);

    return `111${leftWidths.join("")}11111${rightWidths.join("")}111`;
}

/** The wide ones of the five bars of a digit in Interleaved 2 of 5. */
const interleavedWidths = [
    "11331",
    "31113",
    "13113",
    "33111",
    "11313",
    "31311",
    "13311",
    "11133",
    "31131",
    "13131",
];

/** Writes pairs of digits, one in the bars and one in the gaps. */
function encodeInterleaved(digits: string): string {
    let widths = "1111";
    for (let index = 0; index < digits.length; index += 2) {
        const bars = interleavedWidths[Number(digits[index])]!;
        const gaps = interleavedWidths[Number(digits[index + 1])]!;
        for (let place = 0; place < 5; place += 1) {
            widths += bars[place]! + gaps[place]!;
        }
    }

    return `${widths}311`;
}
