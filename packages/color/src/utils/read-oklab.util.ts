import type { ColorInputType, RgbChannelsType } from "../types/color.type.js";
import type { OklabColorType } from "../types/color-space.type.js";
import { mapOklabToSrgb } from "./gamut.util.js";
import { srgbToOklab } from "./oklab.util.js";
import { readColorText } from "./read-color-text.util.js";

/** A color read as OKLab, with its sRGB channels when it was written in sRGB. */
export type ReadColorType = OklabColorType & { srgb?: RgbChannelsType };

/**
 * Reads a color argument as OKLab without clipping it to sRGB: `undefined`
 * for a string that is not a color.
 */
export function readOklabColor(
    color: ColorInputType,
): ReadColorType | undefined {
    if (typeof color !== "string") {
        return fromChannels(color, color.alpha ?? 1);
    }

    const read = readColorText(color);
    if (read === undefined) return undefined;

    return read.oklab
        ? { ...read.oklab, alpha: read.alpha }
        : fromChannels(read, read.alpha);
}

/**
 * Returns the sRGB channels of a read color: the written ones when they are
 * inside sRGB, so no conversion changes them, and otherwise the gamut mapped
 * ones.
 */
export function toSrgbChannels(color: ReadColorType): RgbChannelsType {
    const written = color.srgb;
    if (
        written &&
        [written.red, written.green, written.blue].every(
            (channel) => channel >= 0 && channel <= 255,
        )
    ) {
        return written;
    }

    return mapOklabToSrgb(color);
}

/** Reads sRGB channels and an alpha as a read color. */
function fromChannels(
    { red, green, blue }: RgbChannelsType,
    alpha: number,
): ReadColorType {
    const srgb = { red, green, blue };

    return { ...srgbToOklab(srgb), alpha, srgb };
}
