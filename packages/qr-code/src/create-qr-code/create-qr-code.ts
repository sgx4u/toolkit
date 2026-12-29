import { assertErrorCorrection } from "../utils/error-correction.util.js";
import type {
    CreateQrCodeArgumentsType,
    QrCodeErrorCorrectionType,
    QrCodeType,
} from "./create-qr-code.type.js";

/** The encoding of one whole text: its mode and its data as bits. */
type SegmentType = {
    /** The 4 bit mode indicator. */
    mode: number;
    /** The bits of the character count for versions 1–9, 10–26 and 27–40. */
    countBits: readonly [number, number, number];
    /** Characters in the text, or bytes in byte mode. */
    count: number;
    /** The data as `[value, bit length]` pairs. */
    chunks: [number, number][];
    /** The bit length of all chunks together. */
    length: number;
};

/** A square grid being filled, with the modules that data may not use. */
type GridType = {
    size: number;
    modules: boolean[][];
    isFunction: boolean[][];
};

/** The longest text any version holds: 7,089 digits. */
const maximumLength = 7089;

const alphanumericCharacters = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

/** The two format bits and the column of the tables below, per level. */
const levels: Record<
    QrCodeErrorCorrectionType,
    { formatBits: number; index: number }
> = {
    low: { formatBits: 1, index: 0 },
    medium: { formatBits: 0, index: 1 },
    quartile: { formatBits: 3, index: 2 },
    high: { formatBits: 2, index: 3 },
};

/** Error correction codewords in each block, per level, versions 1 to 40. */
const eccCodewordsPerBlock = [
    [
        7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30,
        28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
        30, 30, 30, 30,
    ],
    [
        10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26,
        26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
        28, 28, 28, 28,
    ],
    [
        13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28,
        26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
        30, 30, 30, 30,
    ],
    [
        17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28,
        26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
        30, 30, 30, 30,
    ],
] as const;

/** Error correction blocks the data is split into, per level, versions 1 to 40. */
const blockCounts = [
    [
        1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10,
        12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
    ],
    [
        1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17,
        17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47,
        49,
    ],
    [
        1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23,
        23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65,
        68,
    ],
    [
        1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25,
        25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74,
        77, 81,
    ],
] as const;

/** Whether the mask of each of the 8 patterns turns a module over. */
const maskRules: ((row: number, column: number) => boolean)[] = [
    (row, column) => (row + column) % 2 === 0,
    (row) => row % 2 === 0,
    (_row, column) => column % 3 === 0,
    (row, column) => (row + column) % 3 === 0,
    (row, column) => (Math.floor(row / 2) + Math.floor(column / 3)) % 2 === 0,
    (row, column) => ((row * column) % 2) + ((row * column) % 3) === 0,
    (row, column) => (((row * column) % 2) + ((row * column) % 3)) % 2 === 0,
    (row, column) => (((row + column) % 2) + ((row * column) % 3)) % 2 === 0,
];

/**
 * Makes a QR code for a text, as a grid of dark and light modules.
 *
 * The code follows ISO/IEC 18004, and the smallest version that holds the
 * text is picked. Digits alone, and text of digits, capital letters, spaces
 * and `$ % * + - . / :`, are stored in the shorter numeric and alphanumeric
 * forms. Any other text is stored as UTF-8 bytes, so its length counts in
 * bytes; half of a surrogate pair is stored as `U+FFFD`. All 8 masks are
 * scored by the four penalty rules of the standard and the best one is used.
 *
 * The grid has no margin. When you draw it, leave 4 light modules on every
 * side, or scanners may not find the code.
 *
 * @returns `undefined` when the text does not fit in version 40: at most
 * 7,089 digits, 4,296 alphanumeric characters or 2,953 bytes at `"low"`.
 * @throws {RangeError} When `minimumVersion` is not a whole number from 1 to
 * 40, or `errorCorrection` is not one of the four levels.
 * @example
 * createQrCode("https://example.com")?.size; // 25
 * @example
 * createQrCode({ text: "12345", errorCorrection: "high" })?.version; // 1
 * @see {@link formatQrCodeSvg}
 */
export function createQrCode(
    input: string | CreateQrCodeArgumentsType,
): QrCodeType | undefined {
    const {
        text,
        errorCorrection = "medium",
        minimumVersion = 1,
    } = typeof input === "string" ? { text: input } : input;

    if (
        !Number.isInteger(minimumVersion) ||
        minimumVersion < 1 ||
        minimumVersion > 40
    ) {
        throw new RangeError(
            `createQrCode: minimumVersion must be a whole number from 1 to 40, received ${minimumVersion}`,
        );
    }

    assertErrorCorrection("createQrCode", errorCorrection);
    // Ends early so that a huge text is not encoded first.
    if (text.length > maximumLength) return undefined;

    const level = levels[errorCorrection];
    const segment = toSegment(text);
    for (let version = minimumVersion; version <= 40; version += 1) {
        const blockCount = blockCounts[level.index]![version - 1]!;
        const eccLength = eccCodewordsPerBlock[level.index]![version - 1]!;
        const codewordCount = countCodewords(version);
        const dataLength = codewordCount - blockCount * eccLength;
        const countBits =
            segment.countBits[version < 10 ? 0 : version < 27 ? 1 : 2];
        if (4 + countBits + segment.length > dataLength * 8) continue;

        const data = toDataCodewords(segment, countBits, dataLength);
        const codewords = addErrorCorrection(data, blockCount, eccLength);
        const modules = drawModules(version, codewords, level.formatBits);

        return {
            version,
            size: modules.length,
            errorCorrection,
            modules,
        };
    }

    return undefined;
}

/** Picks the shortest of the three modes that holds the whole text. */
function toSegment(text: string): SegmentType {
    const chunks: [number, number][] = [];

    if (/^[0-9]+$/.test(text)) {
        for (let start = 0; start < text.length; start += 3) {
            const digits = text.slice(start, start + 3);
            chunks.push([Number(digits), digits.length * 3 + 1]);
        }

        return toSegmentOf(0b0001, [10, 12, 14], text.length, chunks);
    }

    if (/^[0-9A-Z $%*+\-./:]+$/.test(text)) {
        for (let start = 0; start < text.length; start += 2) {
            const first = alphanumericCharacters.indexOf(text[start]!);
            if (start + 1 === text.length) {
                chunks.push([first, 6]);
                continue;
            }

            const second = alphanumericCharacters.indexOf(text[start + 1]!);
            chunks.push([first * 45 + second, 11]);
        }

        return toSegmentOf(0b0010, [9, 11, 13], text.length, chunks);
    }

    const bytes = new TextEncoder().encode(text);
    for (const byte of bytes) chunks.push([byte, 8]);

    return toSegmentOf(0b0100, [8, 16, 16], bytes.length, chunks);
}

/** Counts the codewords, data and error correction, a version has room for. */
function countCodewords(version: number): number {
    let bits = (16 * version + 128) * version + 64;
    if (version >= 2) {
        const alignments = Math.floor(version / 7) + 2;
        bits -= (25 * alignments - 10) * alignments - 55;
    }
    if (version >= 7) bits -= 36;

    return Math.floor(bits / 8);
}

/** Writes the segment as data codewords, ended and padded to `dataLength`. */
function toDataCodewords(
    segment: SegmentType,
    countBits: number,
    dataLength: number,
): Uint8Array {
    const data = new Uint8Array(dataLength);
    let position = 0;
    const append = (value: number, length: number): void => {
        for (let bit = length - 1; bit >= 0; bit -= 1) {
            if ((value >>> bit) & 1) {
                data[position >>> 3]! |= 0x80 >>> (position & 7);
            }

            position += 1;
        }
    };

    append(segment.mode, 4);
    append(segment.count, countBits);
    for (const [value, length] of segment.chunks) append(value, length);
    // The terminator and the bits that fill its byte are already zero.
    position = Math.min(position + 4, dataLength * 8);

    let pad = 0xec;
    for (let index = Math.ceil(position / 8); index < dataLength; index += 1) {
        data[index] = pad;
        pad ^= 0xec ^ 0x11;
    }

    return data;
}

/**
 * Splits the data into blocks, adds Reed–Solomon codewords to each and
 * interleaves them in the order they are placed in the code.
 */
function addErrorCorrection(
    data: Uint8Array,
    blockCount: number,
    eccLength: number,
): number[] {
    const generator = createGenerator(eccLength);
    // The last blocks hold one data codeword more than the first ones.
    const shortLength = Math.floor(data.length / blockCount);
    const longBlockCount = data.length % blockCount;
    const blocks: Uint8Array[] = [];
    const corrections: Uint8Array[] = [];

    let start = 0;
    for (let index = 0; index < blockCount; index += 1) {
        const length =
            shortLength + (index < blockCount - longBlockCount ? 0 : 1);
        const block = data.subarray(start, start + length);
        blocks.push(block);
        corrections.push(getRemainder(block, generator));
        start += length;
    }

    const codewords: number[] = [];
    for (let index = 0; index <= shortLength; index += 1) {
        for (const block of blocks) {
            if (index < block.length) codewords.push(block[index]!);
        }
    }
    for (let index = 0; index < eccLength; index += 1) {
        for (const correction of corrections) {
            codewords.push(correction[index]!);
        }
    }

    return codewords;
}

/** Draws the whole code and applies the mask with the lowest penalty. */
function drawModules(
    version: number,
    codewords: number[],
    levelBits: number,
): boolean[][] {
    const size = version * 4 + 17;
    const grid: GridType = {
        size,
        modules: createSquare(size),
        isFunction: createSquare(size),
    };
    drawFunctionPatterns(grid, version);
    drawCodewords(grid, codewords);

    let bestMask = 0;
    let bestPenalty = Number.POSITIVE_INFINITY;
    for (let mask = 0; mask < maskRules.length; mask += 1) {
        drawFormatBits(grid, levelBits, mask);
        applyMask(grid, mask);
        const penalty = scorePenalty(grid.modules);
        if (penalty < bestPenalty) {
            bestMask = mask;
            bestPenalty = penalty;
        }

        // Applying a mask twice takes it off again.
        applyMask(grid, mask);
    }

    drawFormatBits(grid, levelBits, bestMask);
    applyMask(grid, bestMask);

    return grid.modules;
}

/** Builds a segment and adds up the bit length of its chunks. */
function toSegmentOf(
    mode: number,
    countBits: SegmentType["countBits"],
    count: number,
    chunks: [number, number][],
): SegmentType {
    let length = 0;
    for (const [, bits] of chunks) length += bits;

    return { mode, countBits, count, chunks, length };
}

/** The Reed–Solomon generator polynomial, without its leading 1. */
function createGenerator(degree: number): Uint8Array {
    const coefficients = new Uint8Array(degree);
    coefficients[degree - 1] = 1;

    let root = 1;
    for (let factor = 0; factor < degree; factor += 1) {
        for (let index = 0; index < degree; index += 1) {
            coefficients[index] =
                multiply(coefficients[index]!, root) ^
                (coefficients[index + 1] ?? 0);
        }

        root = multiply(root, 2);
    }

    return coefficients;
}

/** The error correction codewords of one block. */
function getRemainder(block: Uint8Array, generator: Uint8Array): Uint8Array {
    const remainder = new Uint8Array(generator.length);
    for (const byte of block) {
        const factor = byte ^ remainder[0]!;
        remainder.copyWithin(0, 1);
        remainder[remainder.length - 1] = 0;
        for (let index = 0; index < generator.length; index += 1) {
            remainder[index]! ^= multiply(generator[index]!, factor);
        }
    }

    return remainder;
}

/** A square of `false` values. */
function createSquare(size: number): boolean[][] {
    return Array.from({ length: size }, () =>
        Array.from({ length: size }, () => false),
    );
}

/** Draws the finder, timing, alignment and version patterns. */
function drawFunctionPatterns(grid: GridType, version: number): void {
    const { size } = grid;

    for (let index = 0; index < size; index += 1) {
        setFunction(grid, 6, index, index % 2 === 0);
        setFunction(grid, index, 6, index % 2 === 0);
    }

    for (const [row, column] of [
        [3, 3],
        [3, size - 4],
        [size - 4, 3],
    ] as const) {
        drawSquarePattern(grid, row, column, 4);
    }

    const positions = listAlignmentPositions(version);
    const last = positions.length - 1;
    for (const [rowIndex, row] of positions.entries()) {
        for (const [columnIndex, column] of positions.entries()) {
            // These three places are taken by the finder patterns.
            const isFinder =
                (rowIndex === 0 && columnIndex === 0) ||
                (rowIndex === 0 && columnIndex === last) ||
                (rowIndex === last && columnIndex === 0);
            if (!isFinder) drawSquarePattern(grid, row, column, 2);
        }
    }

    // Reserves the format areas; each mask writes its own bits later.
    drawFormatBits(grid, 0, 0);
    drawVersionBits(grid, version);
}

/** Places the bits in two-module columns, going up and down from the right. */
function drawCodewords(grid: GridType, codewords: number[]): void {
    const { size, modules, isFunction } = grid;
    let index = 0;
    let isUpward = true;

    for (let right = size - 1; right >= 1; right -= 2) {
        // The vertical timing pattern takes all of column 6.
        if (right === 6) right = 5;
        for (let step = 0; step < size; step += 1) {
            const row = isUpward ? size - 1 - step : step;
            for (const column of [right, right - 1]) {
                if (isFunction[row]![column]) continue;
                // The few modules left after the last codeword stay light.
                const byte = codewords[index >>> 3] ?? 0;
                modules[row]![column] =
                    ((byte >>> (7 - (index & 7))) & 1) === 1;
                index += 1;
            }
        }

        isUpward = !isUpward;
    }
}

/** Writes the level and mask, with their check bits, in both places. */
function drawFormatBits(grid: GridType, levelBits: number, mask: number): void {
    const data = (levelBits << 3) | mask;
    let remainder = data;
    for (let step = 0; step < 10; step += 1) {
        remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
    }

    const bits = ((data << 10) | remainder) ^ 0x5412;
    const bitAt = (index: number): boolean => ((bits >>> index) & 1) === 1;
    const { size } = grid;

    for (let index = 0; index <= 5; index += 1) {
        setFunction(grid, index, 8, bitAt(index));
        setFunction(grid, 8, index, bitAt(14 - index));
    }

    setFunction(grid, 7, 8, bitAt(6));
    setFunction(grid, 8, 8, bitAt(7));
    setFunction(grid, 8, 7, bitAt(8));
    for (let index = 0; index < 8; index += 1) {
        setFunction(grid, 8, size - 1 - index, bitAt(index));
    }
    for (let index = 8; index < 15; index += 1) {
        setFunction(grid, size - 15 + index, 8, bitAt(index));
    }

    // This module is dark in every code.
    setFunction(grid, size - 8, 8, true);
}

/** Turns over every data module that the mask selects. */
function applyMask(grid: GridType, mask: number): void {
    const isTurned = maskRules[mask]!;
    for (let row = 0; row < grid.size; row += 1) {
        for (let column = 0; column < grid.size; column += 1) {
            if (grid.isFunction[row]![column]) continue;
            if (isTurned(row, column)) {
                grid.modules[row]![column] = !grid.modules[row]![column];
            }
        }
    }
}

/**
 * Adds up the four penalty rules of the standard: long runs of one color,
 * blocks of 2 by 2, shapes that look like a finder pattern, and an uneven
 * share of dark modules.
 */
function scorePenalty(modules: boolean[][]): number {
    const size = modules.length;
    let penalty = 0;
    let darkCount = 0;

    for (let line = 0; line < size; line += 1) {
        penalty += scoreLine(modules[line]!);
        penalty += scoreLine(modules.map((row) => row[line]!));
    }

    for (let row = 0; row < size; row += 1) {
        for (let column = 0; column < size; column += 1) {
            const isDark = modules[row]![column]!;
            if (isDark) darkCount += 1;
            if (
                row + 1 < size &&
                column + 1 < size &&
                modules[row]![column + 1] === isDark &&
                modules[row + 1]![column] === isDark &&
                modules[row + 1]![column + 1] === isDark
            ) {
                penalty += 3;
            }
        }
    }

    const total = size * size;
    penalty += Math.floor(Math.abs(darkCount * 20 - total * 10) / total) * 10;

    return penalty;
}

/** Multiplies two numbers of GF(2^8) with the polynomial of QR codes. */
function multiply(left: number, right: number): number {
    let product = 0;
    for (let bit = 7; bit >= 0; bit -= 1) {
        product = (product << 1) ^ ((product >>> 7) * 0x11d);
        product ^= ((right >>> bit) & 1) * left;
    }

    return product;
}

/** Sets a module that data and masks leave alone. */
function setFunction(
    grid: GridType,
    row: number,
    column: number,
    isDark: boolean,
): void {
    grid.modules[row]![column] = isDark;
    grid.isFunction[row]![column] = true;
}

/**
 * Draws a finder pattern with its light border (`radius` 4) or an alignment
 * pattern (`radius` 2) around a centre.
 */
function drawSquarePattern(
    grid: GridType,
    centerRow: number,
    centerColumn: number,
    radius: 2 | 4,
): void {
    for (let down = -radius; down <= radius; down += 1) {
        for (let right = -radius; right <= radius; right += 1) {
            const row = centerRow + down;
            const column = centerColumn + right;
            if (row < 0 || row >= grid.size) continue;
            if (column < 0 || column >= grid.size) continue;

            const ring = Math.max(Math.abs(down), Math.abs(right));
            const isDark = radius === 4 ? ring !== 2 && ring !== 4 : ring !== 1;
            setFunction(grid, row, column, isDark);
        }
    }
}

/** The rows and columns on which alignment patterns are centred. */
function listAlignmentPositions(version: number): number[] {
    if (version === 1) return [];

    const count = Math.floor(version / 7) + 2;
    // Version 32 is the one the standard spaces differently from the rule.
    const step =
        version === 32
            ? 26
            : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
    const positions = [6];
    for (let index = count - 2; index >= 0; index -= 1) {
        positions.push(version * 4 + 10 - index * step);
    }

    return positions;
}

/** Writes the version, with its check bits, in versions 7 and above. */
function drawVersionBits(grid: GridType, version: number): void {
    if (version < 7) return;

    let remainder = version;
    for (let step = 0; step < 12; step += 1) {
        remainder = (remainder << 1) ^ ((remainder >>> 11) * 0x1f25);
    }

    const bits = (version << 12) | remainder;

    for (let index = 0; index < 18; index += 1) {
        const isDark = ((bits >>> index) & 1) === 1;
        const near = Math.floor(index / 3);
        const far = grid.size - 11 + (index % 3);
        setFunction(grid, near, far, isDark);
        setFunction(grid, far, near, isDark);
    }
}

/** The penalty of one row or column for long runs and finder-like shapes. */
function scoreLine(line: boolean[]): number {
    let penalty = 0;
    let runLength = 0;
    let window = 0;

    for (let index = 0; index < line.length; index += 1) {
        runLength =
            index > 0 && line[index] === line[index - 1] ? runLength + 1 : 1;
        if (runLength === 5) penalty += 3;
        else if (runLength > 5) penalty += 1;
    }

    // A window of 15 modules: 4 before, the finder shape 1011101 and 4 after.
    // It starts all light and runs 4 past the end, as the margin is light.
    for (let index = 0; index < line.length + 4; index += 1) {
        window = ((window << 1) | (line[index] ? 1 : 0)) & 0x7fff;
        const isShape = ((window >>> 4) & 0x7f) === 0b1011101;
        const isLightBefore = window >>> 11 === 0;
        const isLightAfter = (window & 0xf) === 0;
        if (isShape && (isLightBefore || isLightAfter)) penalty += 40;
    }

    return penalty;
}
