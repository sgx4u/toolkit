import type { ColorSpaceType } from "../types/color-space.type.js";
import { wrapHue } from "./oklch.util.js";
import { clamp } from "./srgb.util.js";

/** The channels of each space, alpha aside, and the range of each one that has a range. */
export const channelRanges: Record<
    ColorSpaceType,
    Record<string, readonly [number, number] | undefined>
> = /* @__PURE__ */ (() => ({
    rgb: { red: [0, 255], green: [0, 255], blue: [0, 255] },
    hsl: { hue: undefined, saturation: [0, 100], lightness: [0, 100] },
    hsv: { hue: undefined, saturation: [0, 100], value: [0, 100] },
    oklab: { lightness: [0, 1], a: undefined, b: undefined },
    oklch: { lightness: [0, 1], chroma: [0, Number.MAX_VALUE], hue: undefined },
}))();

/** Wraps a hue, and keeps another channel inside its range. */
export function limitChannel(
    space: ColorSpaceType,
    channel: string,
    value: number,
): number {
    if (channel === "hue") return wrapHue(value);
    const range = channelRanges[space][channel];

    return range ? clamp(value, range[0], range[1]) : value;
}
