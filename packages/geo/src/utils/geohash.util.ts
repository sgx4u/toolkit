import type { BoundingBoxType, CoordinateType } from "../types/geo.type.js";

/** The 32 digits of a geohash, in order. */
const digits = "0123456789bcdefghjkmnpqrstuvwxyz";

/**
 * The longest geohash read or written. Its cells are some tens of nanometers
 * wide, close to the finest a double can tell apart in degrees.
 */
export const longestGeohash = 20;

/** A geohash cell by its column, row and length. */
export type GeohashCellType = {
    /** Column, counted east from -180. */
    x: number;
    /** Row, counted north from -90. */
    y: number;
    /** Number of characters. */
    length: number;
};

/** How many columns and rows the cells of one length make. */
export function getGridSize(length: number): {
    columns: number;
    rows: number;
} {
    return {
        columns: 2 ** Math.ceil((length * 5) / 2),
        rows: 2 ** Math.floor((length * 5) / 2),
    };
}

/** The cell of one length that holds a checked coordinate. */
export function getCell(
    { latitude, longitude }: CoordinateType,
    length: number,
): GeohashCellType {
    const { columns, rows } = getGridSize(length);

    return {
        x: Math.min(
            columns - 1,
            Math.floor(((longitude + 180) / 360) * columns),
        ),
        y: Math.min(rows - 1, Math.floor(((latitude + 90) / 180) * rows)),
        length,
    };
}

/** Writes a cell as its geohash: column and row bits taken in turn. */
export function writeCell({ x, y, length }: GeohashCellType): string {
    let { columns, rows } = getGridSize(length);
    let column = x;
    let row = y;
    let digit = 0;
    let text = "";
    for (let bit = 0; bit < length * 5; bit += 1) {
        let value: number;
        if (bit % 2 === 0) {
            columns /= 2;
            value = column >= columns ? 1 : 0;
            column -= value * columns;
        } else {
            rows /= 2;
            value = row >= rows ? 1 : 0;
            row -= value * rows;
        }

        digit = digit * 2 + value;
        if (bit % 5 === 4) {
            text += digits.charAt(digit);
            digit = 0;
        }
    }

    return text;
}

/**
 * Reads a geohash of either case, or `undefined` when it is empty, longer than
 * 20 characters or holds another character.
 */
export function readCell(geohash: string): GeohashCellType | undefined {
    const { length } = geohash;
    if (length === 0 || length > longestGeohash) return undefined;
    let x = 0;
    let y = 0;
    let bit = 0;
    for (const character of geohash.toLowerCase()) {
        const digit = digits.indexOf(character);
        if (digit === -1) return undefined;
        for (let place = 16; place >= 1; place /= 2) {
            const value = Math.floor(digit / place) % 2;
            if (bit % 2 === 0) x = x * 2 + value;
            else y = y * 2 + value;

            bit += 1;
        }
    }

    return { x, y, length };
}

/** The area a cell covers. */
export function getCellBox({ x, y, length }: GeohashCellType): BoundingBoxType {
    const { columns, rows } = getGridSize(length);

    return {
        south: (y * 180) / rows - 90,
        west: (x * 360) / columns - 180,
        north: ((y + 1) * 180) / rows - 90,
        east: ((x + 1) * 360) / columns - 180,
    };
}

/** The number a geohash of up to 10 characters stands for, in cell order. */
export function readCellIndex(geohash: string): number {
    let index = 0;
    for (const character of geohash) {
        index = index * 32 + digits.indexOf(character);
    }

    return index;
}
