import type { RgbChannelsType } from "../types/color.type.js";
import { isOklabInGamut } from "./gamut.util.js";
import { oklabToSrgb } from "./oklab.util.js";
import type { OklabValuesType } from "./oklab.util.js";

/** The slack that lets a color on the edge of sRGB count as inside it; far below one 8-bit step. */
const edgeTolerance = 1e-6;

/** Halvings of the chroma; enough to settle an 8-bit color. */
const chromaStepCount = 24;

/** Turns an OKLab color into 8-bit sRGB channels, lowering the chroma only as far as the color needs to be inside sRGB. */
export function toDisplayColor(color: OklabValuesType): RgbChannelsType {
    if (isOklabInGamut(color, edgeTolerance)) {
        return roundColor(oklabToSrgb(color));
    }

    let inside = 0;
    let outside = 1;
    for (let step = 0; step < chromaStepCount; step += 1) {
        const middle = (inside + outside) / 2;
        if (isOklabInGamut(scaleChroma(color, middle), edgeTolerance)) {
            inside = middle;
        } else {
            outside = middle;
        }
    }

    return roundColor(oklabToSrgb(scaleChroma(color, inside)));
}

/** Rounds each channel to a whole number. */
export function roundColor({
    red,
    green,
    blue,
}: RgbChannelsType): RgbChannelsType {
    return {
        red: Math.round(red),
        green: Math.round(green),
        blue: Math.round(blue),
    };
}

/** Writes 8-bit channels as a lowercase `#rrggbb`. */
export function formatHex({ red, green, blue }: RgbChannelsType): string {
    return `#${[red, green, blue]
        .map((channel) => channel.toString(16).padStart(2, "0"))
        .join("")}`;
}

/** Multiplies the chroma of a color, at the same lightness and hue. */
function scaleChroma(
    { lightness, a, b }: OklabValuesType,
    factor: number,
): OklabValuesType {
    return { lightness, a: a * factor, b: b * factor };
}
