import type { RgbChannelsType } from "../types/color.type.js";
import { srgbToOklab } from "../utils/oklab.util.js";
import type { OklabValuesType } from "../utils/oklab.util.js";
import type {
    DominantColorType,
    GetDominantColorsArgumentsType,
} from "./get-dominant-colors.type.js";

/** Pixels with less alpha than this, out of 255, show mostly what is behind them. */
const opaqueAlphaLimit = 128;

/** The OKLab distance under which two colors are one group. */
const groupDistance = 0.1;

/** Pixels counted together, with the sums of their channels. */
type PixelGroupType = RgbChannelsType & { pixelCount: number };

/** A group of similar colors, and the OKLab color of its most common shade. */
type ColorGroupType = PixelGroupType & { center: OklabValuesType };

/**
 * Returns the main colors of an image, the most common first.
 *
 * Similar colors are one group: shades are collected around the most common
 * ones, and the color given is the average of the group. Its `share` is the
 * part of the counted pixels in it, so the shares add up to 1 when every
 * group fits in `count`. Pixels under half opacity are skipped. An image
 * with no other pixel gives an empty list. A call with no answer gives
 * `undefined`. The work grows with the number of pixels, so scale a large
 * photo down first. The input is not changed.
 *
 * @example
 * // Two red pixels, one blue and one see-through.
 * getDominantColors({
 *     pixels: [255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255, 0, 0, 0, 0],
 * })
 * // [
 * //     { color: { red: 255, green: 0, blue: 0, alpha: 1 }, share: 0.6666666666666666 },
 * //     { color: { red: 0, green: 0, blue: 255, alpha: 1 }, share: 0.3333333333333333 },
 * // ]
 * @see {@link getColorName} Names a color.
 */
export function getDominantColors({
    pixels,
    count = 5,
}: GetDominantColorsArgumentsType): DominantColorType[] | undefined {
    if (pixels.length % 4 !== 0 || !Number.isInteger(count) || count < 0) {
        return undefined;
    }

    const shades = countShades(pixels);
    const total = shades.reduce((sum, shade) => sum + shade.pixelCount, 0);

    return groupShades(shades)
        .sort((first, second) => second.pixelCount - first.pixelCount)
        .slice(0, count)
        .map((group) => ({
            color: { ...averageColor(group), alpha: 1 },
            share: group.pixelCount / total,
        }));
}

/** Counts the opaque pixels in shades of 5 bits for each channel, the most common shade first. */
function countShades(pixels: ArrayLike<number>): PixelGroupType[] {
    const shades = new Map<number, PixelGroupType>();
    for (let index = 0; index < pixels.length; index += 4) {
        if (pixels[index + 3]! < opaqueAlphaLimit) continue;

        const red = pixels[index]!;
        const green = pixels[index + 1]!;
        const blue = pixels[index + 2]!;
        const key = ((red >> 3) << 10) | ((green >> 3) << 5) | (blue >> 3);
        const shade = shades.get(key);
        if (shade === undefined) {
            shades.set(key, { pixelCount: 1, red, green, blue });
        } else {
            shade.pixelCount += 1;
            shade.red += red;
            shade.green += green;
            shade.blue += blue;
        }
    }

    return [...shades.values()].sort(
        (first, second) => second.pixelCount - first.pixelCount,
    );
}

/** Joins each shade to the nearest earlier group that is close enough, or starts a group. */
function groupShades(shades: readonly PixelGroupType[]): ColorGroupType[] {
    const groups: ColorGroupType[] = [];
    for (const shade of shades) {
        const center = srgbToOklab(averageColor(shade));
        let nearest: ColorGroupType | undefined;
        let smallest = groupDistance;
        for (const group of groups) {
            const distance = Math.hypot(
                group.center.lightness - center.lightness,
                group.center.a - center.a,
                group.center.b - center.b,
            );
            if (distance < smallest) {
                nearest = group;
                smallest = distance;
            }
        }

        if (nearest === undefined) {
            groups.push({ ...shade, center });
        } else {
            nearest.pixelCount += shade.pixelCount;
            nearest.red += shade.red;
            nearest.green += shade.green;
            nearest.blue += shade.blue;
        }
    }

    return groups;
}

/** Returns the average channels of a group of pixels. */
function averageColor(group: PixelGroupType): RgbChannelsType {
    return {
        red: group.red / group.pixelCount,
        green: group.green / group.pixelCount,
        blue: group.blue / group.pixelCount,
    };
}
