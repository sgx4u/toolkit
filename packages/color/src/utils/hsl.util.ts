import type { RgbChannelsType } from "../types/color.type.js";
import type { HslColorType, HsvColorType } from "../types/color-space.type.js";
import { wrapHue } from "./oklch.util.js";

/** A spread of channels, from 0 to 1, below this is rounding noise, so the color is a gray. */
const grayDeltaLimit = 1e-6;

/** Converts sRGB channels to HSL; a gray gets hue 0. */
export function rgbToHsl(color: RgbChannelsType): Omit<HslColorType, "alpha"> {
    const { max, min, delta, hue } = measureChannels(color);
    const lightness = (max + min) / 2;
    const spread = 1 - Math.abs(2 * lightness - 1);
    const saturation = delta === 0 ? 0 : Math.min(1, delta / spread);

    return { hue, saturation: saturation * 100, lightness: lightness * 100 };
}

/** Converts sRGB channels to HSV; a gray gets hue 0. */
export function rgbToHsv(color: RgbChannelsType): Omit<HsvColorType, "alpha"> {
    const { max, delta, hue } = measureChannels(color);
    const saturation = delta === 0 ? 0 : delta / max;

    return { hue, saturation: saturation * 100, value: max * 100 };
}

/** Converts HSL, with a hue from 0 to 360 and percentages from 0 to 100, to sRGB channels, by the CSS Color 4 formula. */
export function hslToRgb({
    hue,
    saturation,
    lightness,
}: Omit<HslColorType, "alpha">): RgbChannelsType {
    const light = lightness / 100;
    const spread = (saturation / 100) * Math.min(light, 1 - light);
    const channel = (offset: number): number => {
        const k = (offset + hue / 30) % 12;

        return (light - spread * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
    };

    return { red: channel(0), green: channel(8), blue: channel(4) };
}

/** Converts HSV, with a hue from 0 to 360 and percentages from 0 to 100, to sRGB channels. */
export function hsvToRgb({
    hue,
    saturation,
    value,
}: Omit<HsvColorType, "alpha">): RgbChannelsType {
    const channel = (offset: number): number => {
        const k = (offset + hue / 60) % 6;
        const cut = (saturation / 100) * Math.max(0, Math.min(k, 4 - k, 1));

        return (value / 100) * (1 - cut) * 255;
    };

    return { red: channel(5), green: channel(3), blue: channel(1) };
}

/**
 * Returns the largest and smallest channel, from 0 to 1, their difference, and
 * the hue HSL and HSV share. A gray has a difference of 0 and hue 0.
 */
function measureChannels(color: RgbChannelsType): {
    max: number;
    min: number;
    delta: number;
    hue: number;
} {
    const red = color.red / 255;
    const green = color.green / 255;
    const blue = color.blue / 255;
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const delta = max - min;
    if (delta < grayDeltaLimit) return { max, min, delta: 0, hue: 0 };

    let hue: number;
    if (max === red) hue = (green - blue) / delta;
    else if (max === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;

    return { max, min, delta, hue: wrapHue(hue * 60) };
}
