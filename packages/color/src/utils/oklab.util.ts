import type { RgbChannelsType } from "../types/color.type.js";
import { encodeChannel, linearizeChannel } from "./srgb.util.js";

/** A color in OKLab: lightness from 0 to 1, and the green-red and blue-yellow axes. */
export type OklabValuesType = {
    lightness: number;
    a: number;
    b: number;
};

/** Three numbers: the red, green and blue light of a color, or one row of a matrix. */
type TripleType = readonly [number, number, number];

/** A three-by-three matrix, as its rows. */
type MatrixType = readonly [TripleType, TripleType, TripleType];

// The four tables are Björn Ottosson's published OKLab matrices.
const linearSrgbToCone: MatrixType = [
    [0.4122214708, 0.5363325363, 0.0514459929],
    [0.2119034982, 0.6806995451, 0.1073969566],
    [0.0883024619, 0.2817188376, 0.6299787005],
];
const coneToOklab: MatrixType = [
    [0.2104542553, 0.793617785, -0.0040720468],
    [1.9779984951, -2.428592205, 0.4505937099],
    [0.0259040371, 0.7827717662, -0.808675766],
];
const oklabToCone: MatrixType = [
    [1, 0.3963377774, 0.2158037573],
    [1, -0.1055613458, -0.0638541728],
    [1, -0.0894841775, -1.291485548],
];
const coneToLinearSrgb: MatrixType = [
    [4.0767416621, -3.3077115913, 0.2309699292],
    [-1.2684380046, 2.6097574011, -0.3413193965],
    [-0.0041960863, -0.7034186147, 1.707614701],
];

/**
 * Converts an OKLab color to sRGB channels, 0 to 255 and not rounded.
 *
 * @decision A color outside the sRGB range has each channel clipped to 0 or 255, which is what a browser shows on an sRGB screen; no gamut mapping runs.
 */
export function oklabToSrgb(color: OklabValuesType): RgbChannelsType {
    const [red, green, blue] = oklabToLinearSrgb(color);

    return {
        red: encodeChannel(red),
        green: encodeChannel(green),
        blue: encodeChannel(blue),
    };
}

/** Converts an OKLab color to linear sRGB light; a value outside 0 to 1 marks a color outside the sRGB range. */
export function oklabToLinearSrgb(color: OklabValuesType): TripleType {
    const cone = multiply(oklabToCone, [color.lightness, color.a, color.b]);

    return multiply(coneToLinearSrgb, [
        cone[0] ** 3,
        cone[1] ** 3,
        cone[2] ** 3,
    ]);
}

/** Converts sRGB channels to OKLab. */
export function srgbToOklab(color: RgbChannelsType): OklabValuesType {
    const cone = multiply(linearSrgbToCone, [
        linearizeChannel(color.red),
        linearizeChannel(color.green),
        linearizeChannel(color.blue),
    ]);
    const [lightness, a, b] = multiply(coneToOklab, [
        Math.cbrt(cone[0]),
        Math.cbrt(cone[1]),
        Math.cbrt(cone[2]),
    ]);

    return { lightness, a, b };
}

/** Multiplies a matrix by a column of three numbers. */
function multiply(matrix: MatrixType, column: TripleType): TripleType {
    return [
        multiplyRow(matrix[0], column),
        multiplyRow(matrix[1], column),
        multiplyRow(matrix[2], column),
    ];
}

/** Multiplies one row of a matrix by a column of three numbers. */
function multiplyRow(row: TripleType, column: TripleType): number {
    return row[0] * column[0] + row[1] * column[1] + row[2] * column[2];
}
