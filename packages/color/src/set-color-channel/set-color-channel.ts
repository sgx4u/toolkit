import type { RgbColorType } from "../types/color.type.js";
import type {
    ColorSpaceType,
    ColorSpaceValuesType,
} from "../types/color-space.type.js";
import { limitChannel } from "../utils/channel.util.js";
import { colorSpaceToSrgb, toColorSpace } from "../utils/color-space.util.js";
import { readOklabColor, toSrgbChannels } from "../utils/read-oklab.util.js";
import { clamp } from "../utils/srgb.util.js";
import type { SetColorChannelArgumentsType } from "./set-color-channel.type.js";

/**
 * Returns a color with one channel of a color space set to a value.
 *
 * The result is inside sRGB: when the changed color is not, its chroma is
 * lowered as `clampToGamut` does. A gray has hue 0, so giving a gray chroma or
 * saturation tints it red in `hsl` and `hsv`, and pink in `oklch`. Alpha is
 * kept unless it is the channel. Channels are not rounded to whole numbers. A
 * string that is not a color, or a value that is not a finite number, gives
 * `undefined`. The input is not changed.
 *
 * @example
 * formatColor({
 *     color: setColorChannel({ color: "#336699", space: "hsl", channel: "lightness", value: 80 })!,
 *     format: "hex",
 * }) // "#b3cce6"
 * @example
 * setColorChannel({ color: "red", space: "rgb", channel: "alpha", value: 0.5 })
 * // red with an alpha of 0.5
 * @see {@link convertColor} Gives the channels of a space.
 * @see {@link lighten} Changes lightness by a step.
 * @see {@link createColorFromValues} Makes a color from all the values of a space.
 */
export function setColorChannel({
    color,
    space,
    channel,
    value,
}: SetColorChannelArgumentsType): Required<RgbColorType> | undefined {
    const source = readOklabColor(color);
    if (source === undefined || !Number.isFinite(value)) return undefined;

    if (channel === "alpha") {
        return {
            ...toSrgbChannels(source),
            alpha: clamp(value, 0, 1),
        };
    }

    const changed = {
        ...toColorSpace(source, space),
        [channel]: limitChannel(space, channel, value),
    } as ColorSpaceValuesType[ColorSpaceType];

    return {
        ...colorSpaceToSrgb(changed, space),
        alpha: source.alpha,
    };
}
