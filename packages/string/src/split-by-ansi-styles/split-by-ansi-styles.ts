import { splitAnsiParts } from "../utils/ansi.util.js";
import type {
    AnsiColorNameType,
    AnsiColorType,
    AnsiStylePartType,
} from "./split-by-ansi-styles.type.js";

/** The style in force at one place of the text. */
type StyleType = Omit<AnsiStylePartType, "text">;

/** The names of the 16 colors, in the order of their numbers. */
const colorNames: readonly AnsiColorNameType[] = [
    "black",
    "red",
    "green",
    "yellow",
    "blue",
    "magenta",
    "cyan",
    "white",
    "brightBlack",
    "brightRed",
    "brightGreen",
    "brightYellow",
    "brightBlue",
    "brightMagenta",
    "brightCyan",
    "brightWhite",
];

/** The channel values of the 6 by 6 by 6 color cube of the 256 colors. */
const cubeLevels = [0, 95, 135, 175, 215, 255];

const flagsByCode: Readonly<Record<number, Partial<StyleType>>> = {
    1: { isBold: true },
    2: { isDim: true },
    3: { isItalic: true },
    4: { isUnderlined: true },
    7: { isInverse: true },
    9: { isStruckThrough: true },
    21: { isUnderlined: true },
    22: { isBold: false, isDim: false },
    23: { isItalic: false },
    24: { isUnderlined: false },
    27: { isInverse: false },
    29: { isStruckThrough: false },
};

/**
 * Splits terminal output into runs of plain text, each with the style in
 * force over it.
 *
 * Use it to draw the colored output of a command as spans. Joining every
 * `text` gives what {@link stripAnsi} gives. A style lasts, across lines,
 * until a sequence changes it, and neighboring text of one style is one part.
 * The colors and the bold, faint, italic, underline, inverse and strike
 * settings of SGR sequences are read, with the parameters of a 256-color or
 * 24-bit color split by `;` or `:`. The 16 named colors stay names, also when
 * written as one of the 256, and the other colors are `#rrggbb`. An unknown
 * code is ignored, and so is the rest of a sequence after an extended color
 * that is cut short. An OSC 8 link gives `url` to the text up to its end.
 * Other sequences, such as cursor movement, are dropped and not carried out,
 * and a carriage return or backspace stays in the text. Each call starts with
 * no style, so give it a log as a whole. An empty text, or one of sequences
 * only, gives `[]`. Nothing throws and no input is mutated.
 *
 * @example
 * splitByAnsiStyles("\u001B[31mfail\u001B[0m ok")
 * // [{ text: "fail", foreground: "red", isBold: false, isDim: false, isItalic: false, isUnderlined: false, isInverse: false, isStruckThrough: false },
 * //  { text: " ok", isBold: false, isDim: false, isItalic: false, isUnderlined: false, isInverse: false, isStruckThrough: false }]
 * splitByAnsiStyles("\u001B[38;5;208mwarn")[0]?.foreground // "#ff8700"
 * splitByAnsiStyles("") // []
 * @see {@link stripAnsi} Removes the sequences and keeps only the text.
 * @see {@link splitByRanges} Splits text at positions that are known.
 */
export function splitByAnsiStyles(text: string): AnsiStylePartType[] {
    const parts: AnsiStylePartType[] = [];
    let style = createPlainStyle();
    for (const part of splitAnsiParts(text)) {
        if (part.isEscape) {
            style = applyEscape(style, part.text);
            continue;
        }

        // An ESC that starts no sequence is dropped, as `stripAnsi` does.
        const plain = part.text.replaceAll("\u001B", "");
        if (plain.length === 0) continue;

        const previous = parts.at(-1);
        if (previous !== undefined && isSameStyle(previous, style)) {
            previous.text += plain;
        } else {
            parts.push({ text: plain, ...style });
        }
    }

    return parts;
}

/** The style of text before any sequence. */
function createPlainStyle(): StyleType {
    return {
        isBold: false,
        isDim: false,
        isItalic: false,
        isUnderlined: false,
        isInverse: false,
        isStruckThrough: false,
    };
}

/** The style after one escape sequence. */
function applyEscape(style: StyleType, escape: string): StyleType {
    if (escape.startsWith("\u001B]8;")) return applyLink(style, escape);

    if (!escape.startsWith("\u001B[") || !escape.endsWith("m")) return style;

    // A private sequence, such as `ESC [ > 4 m`, is not about the style.
    const body = escape.slice(2, -1);

    return /^[\d;:]*$/u.test(body)
        ? applyGraphics(style, body.split(";"))
        : style;
}

/** Whether a part already has the style. */
function isSameStyle(part: AnsiStylePartType, style: StyleType): boolean {
    return (
        part.foreground === style.foreground &&
        part.background === style.background &&
        part.isBold === style.isBold &&
        part.isDim === style.isDim &&
        part.isItalic === style.isItalic &&
        part.isUnderlined === style.isUnderlined &&
        part.isInverse === style.isInverse &&
        part.isStruckThrough === style.isStruckThrough &&
        part.url === style.url
    );
}

/** The style after an OSC 8 sequence, which opens or closes a link. */
function applyLink(style: StyleType, escape: string): StyleType {
    const body = escape.slice(4, escape.endsWith("\u0007") ? -1 : -2);
    const separator = body.indexOf(";");
    const url = separator === -1 ? "" : body.slice(separator + 1);
    const { url: _closed, ...rest } = style;

    return url === "" ? rest : { ...rest, url };
}

/** The style after the parameters of one SGR sequence. */
function applyGraphics(
    style: StyleType,
    parameters: readonly string[],
): StyleType {
    let next = { ...style };
    for (let index = 0; index < parameters.length; index += 1) {
        const fields = parameters[index]!.split(":");
        const code = Number(fields[0]);
        if (code === 38 || code === 48 || code === 58) {
            const isJoined = fields.length > 1;
            const color = isJoined
                ? readJoinedColor(fields)
                : readSpreadColor(parameters, index);
            if (color === undefined) break;
            if (!isJoined) index += color.length;
            // 58 colors the underline, which a part does not carry.
            if (color.value !== undefined && code !== 58) {
                next[code === 38 ? "foreground" : "background"] = color.value;
            }
        } else if (code === 0) {
            const { url } = next;
            next = createPlainStyle();
            if (url !== undefined) next.url = url;
        } else if (code === 4 && fields[1] !== undefined) {
            next.isUnderlined = Number(fields[1]) !== 0;
        } else {
            applyCode(next, code);
        }
    }

    return next;
}

/** A color read from parameters, and how many followed the 38, 48 or 58. */
type ReadColorType = { value: AnsiColorType | undefined; length: number };

/** Reads `38:5:n`, `38:2:r:g:b` or `38:2:space:r:g:b`. */
function readJoinedColor(fields: readonly string[]): ReadColorType | undefined {
    const [, mode] = fields;
    if (mode === "5") {
        return { value: toIndexedColor(Number(fields[2])), length: 0 };
    }
    if (mode !== "2" || fields.length < 5) return undefined;

    const start = fields.length > 5 ? 3 : 2;

    return {
        value: toHexColor(fields.slice(start, start + 3).map(Number)),
        length: 0,
    };
}

/** Reads the `5;n` or `2;r;g;b` after the parameter at `index`. */
function readSpreadColor(
    parameters: readonly string[],
    index: number,
): ReadColorType | undefined {
    const mode = parameters[index + 1];
    const length = mode === "5" ? 2 : mode === "2" ? 4 : 0;
    if (length === 0 || index + length >= parameters.length) return undefined;

    const numbers = parameters.slice(index + 2, index + length + 1).map(Number);

    return {
        value: mode === "5" ? toIndexedColor(numbers[0]!) : toHexColor(numbers),
        length,
    };
}

/** Changes `style` by one code that takes no further parameters. */
function applyCode(style: StyleType, code: number): void {
    if (code === 39) delete style.foreground;
    else if (code === 49) delete style.background;
    else if (code >= 30 && code <= 37)
        style.foreground = colorNames[code - 30]!;
    else if (code >= 40 && code <= 47)
        style.background = colorNames[code - 40]!;
    else if (code >= 90 && code <= 97)
        style.foreground = colorNames[code - 82]!;
    else if (code >= 100 && code <= 107) {
        style.background = colorNames[code - 92]!;
    } else Object.assign(style, flagsByCode[code]);
}

/** The color of one of the 256 numbers, or `undefined` outside them. */
function toIndexedColor(number: number): AnsiColorType | undefined {
    if (!(number >= 0 && number <= 255)) return undefined;
    if (number < 16) return colorNames[number];
    if (number >= 232) {
        const gray = 8 + (number - 232) * 10;

        return toHexColor([gray, gray, gray]);
    }

    const offset = number - 16;

    return toHexColor(
        [Math.floor(offset / 36), Math.floor(offset / 6) % 6, offset % 6].map(
            (level) => cubeLevels[level]!,
        ),
    );
}

/** `#rrggbb` for three channels of 0 to 255, or `undefined`. */
function toHexColor(channels: readonly number[]): `#${string}` | undefined {
    if (!channels.every((channel) => channel >= 0 && channel <= 255)) {
        return undefined;
    }

    const digits = channels.map((channel) =>
        channel.toString(16).padStart(2, "0"),
    );

    return `#${digits.join("")}`;
}
