import type { ColorInputType, RgbColorType } from "../types/color.type.js";
import type { InterpolationSpaceType } from "../types/interpolation.type.js";
import { mapOklabToSrgb } from "./gamut.util.js";
import { fromOklch, toOklch, wrapHue } from "./oklch.util.js";
import { readOklabColor, toSrgbChannels } from "./read-oklab.util.js";
import type { ReadColorType } from "./read-oklab.util.js";

/** A color ready to mix: the three values of a space, with the hue last in `oklch`, and its alpha. */
export type MixableColorType = {
    values: [number, number, number];
    alpha: number;
};

/** A difference of hues this close to 180 degrees counts as exactly opposite. */
const hueNoiseLimit = 1e-9;

/** Reads colors for mixing in a space, or `undefined` when one cannot be read. */
export function readMixableColors(
    colors: readonly ColorInputType[],
    space: InterpolationSpaceType,
): MixableColorType[] | undefined {
    const mixable: MixableColorType[] = [];
    for (const input of colors) {
        const color = readOklabColor(input);
        if (color === undefined) return undefined;
        mixable.push({ values: toValues(color, space), alpha: color.alpha });
    }

    return mixable;
}

/**
 * Mixes colors by weights that are 0 or more with a sum above 0. As in CSS,
 * the channels count by their alpha, the `oklch` hue counts by weight alone,
 * and a gray gives an `oklch` mix no hue.
 */
export function mixMixableColors(
    colors: readonly MixableColorType[],
    weights: readonly number[],
    space: InterpolationSpaceType,
): Required<RgbColorType> {
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let alpha = 0;
    for (const [index, color] of colors.entries()) {
        alpha += color.alpha * weights[index]!;
    }

    // Divided once, so opaque colors mix to exactly 1.
    alpha /= total;

    const values: [number, number, number] = [0, 0, 0];
    const linearCount = space === "oklch" ? 2 : 3;
    for (const [index, color] of colors.entries()) {
        const share = weights[index]! / total;
        const factor = alpha === 0 ? share : (share * color.alpha) / alpha;
        for (let channel = 0; channel < linearCount; channel += 1) {
            values[channel]! += color.values[channel]! * factor;
        }
    }

    if (space === "oklch") values[2] = mixHues(colors, weights);

    return toSrgb(values, alpha, space);
}

/** Returns the values of a color in the mixing space. */
function toValues(
    color: ReadColorType,
    space: InterpolationSpaceType,
): [number, number, number] {
    if (space === "oklab") return [color.lightness, color.a, color.b];
    if (space === "srgb") {
        const { red, green, blue } = toSrgbChannels(color);

        return [red, green, blue];
    }

    const { lightness, chroma, hue } = toOklch(color);

    return [lightness, chroma, hue];
}

/**
 * Mixes the hues of colors that have one, each step the short way around the
 * circle. Opposite hues have no short way, so the mix moves as CSS does:
 * through the numbers between them.
 */
function mixHues(
    colors: readonly MixableColorType[],
    weights: readonly number[],
): number {
    let hue = 0;
    let total = 0;
    for (const [index, color] of colors.entries()) {
        const [, chroma, next] = color.values;
        // A gray has no say in the hue.
        if (chroma === 0) continue;

        const weight = weights[index]!;
        total += weight;
        let turn = next - hue;
        if (turn > 180 + hueNoiseLimit) turn -= 360;
        else if (turn < -180 - hueNoiseLimit) turn += 360;

        hue = total === weight ? next : wrapHue(hue + turn * (weight / total));
    }

    return hue;
}

/** Writes mixed values as a color inside sRGB. */
function toSrgb(
    [first, second, third]: [number, number, number],
    alpha: number,
    space: InterpolationSpaceType,
): Required<RgbColorType> {
    if (space === "srgb") {
        // The shares can add up to a little over 1.
        return {
            red: Math.min(first, 255),
            green: Math.min(second, 255),
            blue: Math.min(third, 255),
            alpha,
        };
    }

    const oklab =
        space === "oklab"
            ? { lightness: first, a: second, b: third }
            : fromOklch({ lightness: first, chroma: second, hue: third });

    return { ...mapOklabToSrgb(oklab), alpha };
}
