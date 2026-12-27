import type { RgbColorType } from "../types/color.type.js";
import { mapOklabToSrgb } from "../utils/gamut.util.js";
import { fromOklch, toOklch, wrapHue } from "../utils/oklch.util.js";
import { readOklabColor, toSrgbChannels } from "../utils/read-oklab.util.js";
import type {
    ColorHarmonyType,
    GetHarmonyColorsArgumentsType,
} from "./get-harmony-colors.type.js";

/** The hue angles each harmony adds, the color itself first. */
const harmonyAngles: Record<ColorHarmonyType, readonly number[]> = {
    complementary: [0, 180],
    analogous: [0, -30, 30],
    triadic: [0, 120, 240],
    "split-complementary": [0, 150, 210],
    tetradic: [0, 90, 180, 270],
};

/**
 * Returns a color with the colors that go with it by a harmony rule.
 *
 * The list starts with the color itself, followed by the others in the order
 * of their angles. Hues turn in OKLCH, so the colors keep the lightness of the
 * first; a hue that sRGB cannot show as vividly loses some chroma. A gray has
 * no hue, so every color is the same gray. Alpha is kept, and channels are not
 * rounded to whole numbers. A string that is not a color gives `undefined`.
 *
 * @example
 * getHarmonyColors({ color: "#336699", harmony: "complementary" })
 *     ?.map((color) => formatColor({ color, format: "hex" }))
 * // ["#336699", "#865815"]
 * @see {@link rotateHue} Turns a hue by any angle.
 * @see {@link createCategoricalPalette} Makes any number of different colors.
 */
export function getHarmonyColors({
    color,
    harmony,
}: GetHarmonyColorsArgumentsType): Required<RgbColorType>[] | undefined {
    const source = readOklabColor(color);
    if (source === undefined) return undefined;

    const base = toOklch(source);

    return harmonyAngles[harmony].map((angle) => ({
        ...(angle === 0
            ? toSrgbChannels(source)
            : mapOklabToSrgb(
                  fromOklch({ ...base, hue: wrapHue(base.hue + angle) }),
              )),
        alpha: source.alpha,
    }));
}
