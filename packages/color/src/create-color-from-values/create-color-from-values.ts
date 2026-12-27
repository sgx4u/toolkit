import type { RgbColorType } from "../types/color.type.js";
import type {
    ColorSpaceType,
    ColorSpaceValuesType,
} from "../types/color-space.type.js";
import { channelRanges, limitChannel } from "../utils/channel.util.js";
import { colorSpaceToSrgb } from "../utils/color-space.util.js";
import { clamp } from "../utils/srgb.util.js";
import type { CreateColorFromValuesArgumentsType } from "./create-color-from-values.type.js";

/**
 * Makes a color from the values of a color space, the reverse of
 * `convertColor`.
 *
 * The values of `rgb`, `hsl` and `hsv` give the sRGB channels directly. An
 * `oklab` or `oklch` color outside sRGB is brought inside as `clampToGamut`
 * does, so the result is always inside sRGB. A hue wraps, and a value past the
 * range of another channel counts as the nearest end. Alpha is 1 when it is
 * left out. Channels are not rounded to whole numbers. A value that is not a
 * finite number gives `undefined`. The input is not changed.
 *
 * A gray has no hue to read back: `convertColor` gives 0 for it, so keep the
 * values where the hue must survive, as a color picker does.
 *
 * @example
 * createColorFromValues({ space: "hsv", values: { hue: 0, saturation: 50, value: 100 } })
 * // { red: 255, green: 127.5, blue: 127.5, alpha: 1 }
 * @example
 * formatColor({
 *     color: createColorFromValues({
 *         space: "oklch",
 *         values: { lightness: 0.7, chroma: 0.4, hue: 150 },
 *     })!,
 *     format: "hex",
 * }) // "#00c248"
 * @see {@link convertColor} Gives the values of a color.
 * @see {@link setColorChannel} Changes one value of a color.
 */
export function createColorFromValues<Space extends ColorSpaceType>({
    space,
    values,
}: CreateColorFromValuesArgumentsType<Space>):
    Required<RgbColorType> | undefined {
    const { alpha = 1 } = values;
    if (!Number.isFinite(alpha)) return undefined;

    const limited: Record<string, number> = {};
    for (const channel of Object.keys(channelRanges[space])) {
        const value = (values as Record<string, unknown>)[channel] as number;
        if (!Number.isFinite(value)) return undefined;
        limited[channel] = limitChannel(space, channel, value);
    }

    return {
        ...colorSpaceToSrgb(
            limited as unknown as ColorSpaceValuesType[Space],
            space,
        ),
        alpha: clamp(alpha, 0, 1),
    };
}
