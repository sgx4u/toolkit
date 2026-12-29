import {
    deuteranomalyMatrices,
    protanomalyMatrices,
    tritanomalyMatrices,
} from "../data/machado-cvd-matrices.data.js";
import type { MachadoMatrixType } from "../data/machado-cvd-matrices.data.js";
import type { ColorBlindnessType } from "../simulate-color-blindness/simulate-color-blindness.type.js";
import type { RgbColorType } from "../types/color.type.js";
import { clamp, encodeChannel, linearizeChannel } from "./srgb.util.js";

/**
 * The matrices of each vision type, at evenly spaced severities from 0 to 1.
 * Achromatopsia runs from the color itself to the gray of the same WCAG
 * relative luminance.
 */
const visionMatrices: Record<ColorBlindnessType, readonly MachadoMatrixType[]> =
    {
        protanopia: protanomalyMatrices,
        deuteranopia: deuteranomalyMatrices,
        tritanopia: tritanomalyMatrices,
        achromatopsia: [
            [1, 0, 0, 0, 1, 0, 0, 0, 1],
            [
                0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152,
                0.0722,
            ],
        ],
    };

/**
 * Returns the color as seen with a color vision deficiency at a severity from
 * 0 to 1. Alpha is kept. Severity 0 skips the conversion, so the channels come
 * back exactly as they are.
 */
export function simulateBlindness(
    color: Required<RgbColorType>,
    vision: ColorBlindnessType,
    severity: number,
): Required<RgbColorType> {
    const amount = clamp(severity, 0, 1);
    if (amount === 0) return { ...color };

    const matrix = matrixAtSeverity(visionMatrices[vision], amount);
    const red = linearizeChannel(color.red);
    const green = linearizeChannel(color.green);
    const blue = linearizeChannel(color.blue);

    return {
        red: encodeChannel(
            matrix[0] * red + matrix[1] * green + matrix[2] * blue,
        ),
        green: encodeChannel(
            matrix[3] * red + matrix[4] * green + matrix[5] * blue,
        ),
        blue: encodeChannel(
            matrix[6] * red + matrix[7] * green + matrix[8] * blue,
        ),
        alpha: color.alpha,
    };
}

/**
 * Returns the matrix of a severity. One between two steps is the linear blend
 * of those two matrices, as the Machado authors describe.
 */
function matrixAtSeverity(
    matrices: readonly MachadoMatrixType[],
    severity: number,
): MachadoMatrixType {
    const scaled = severity * (matrices.length - 1);
    const index = Math.floor(scaled);
    const lower = matrices[index]!;
    const upper = matrices[index + 1] ?? lower;

    return lower.map(
        (value, entry) => value + (upper[entry]! - value) * (scaled - index),
    ) as unknown as MachadoMatrixType;
}
