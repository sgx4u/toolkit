import type { GetNearestPassingColorArgumentsType } from "./get-nearest-passing-color.type.js";
import {
    oklchFromSrgb,
    srgbFromOklch,
    type OklchColor,
} from "./convert-oklch.js";
import type { RgbColor } from "../parse-color/parse-color.type.js";
import {
    contrastRatio,
    compositeForeground,
} from "../utils/contrast-ratio.util.js";
import {
    assertOptionsObject,
    readColorPair,
} from "../utils/read-color.util.js";
import {
    readContrastLevel,
    readContrastUsage,
} from "../utils/read-wcag-options.util.js";
import { wcagContrastThreshold } from "../utils/wcag-contrast-threshold.util.js";

/** Enough bisections to settle an 8-bit sRGB channel. */
const lightnessSearchStepCount = 24;

type PassingCandidate = {
    hex: string;
    lightnessDelta: number;
};

type ResolvedRgbColor = RgbColor & { alpha: number };

/**
 * Returns the nearest sRGB color whose contrast against the background meets the WCAG threshold.
 *
 * The result is a lowercase `#rrggbb`. Lightness is searched in OKLCH,
 * keeping the hue, and chroma is reduced until the color is inside sRGB.
 *
 * @returns The normalized foreground when it already passes, or `undefined` when neither black nor white can reach the threshold, a color is unrecognized, or the background is translucent.
 * @throws {TypeError} When the argument is not a non-array object, a color has the wrong type, or `level` or `usage` is not a known value.
 * @example
 * getNearestPassingColor({ foreground: "red", background: "white" }); // "#ee0000"
 */
export function getNearestPassingColor(
    options: GetNearestPassingColorArgumentsType,
): string | undefined {
    assertOptionsObject(options, "getNearestPassingColor");

    const level = readContrastLevel(options.level, "getNearestPassingColor");
    const usage = readContrastUsage(options.usage, "getNearestPassingColor");
    const colors = readColorPair(options, "getNearestPassingColor");
    if (colors === undefined) return undefined;

    const threshold = wcagContrastThreshold(level, usage);
    if (colors.background.alpha < 1) return undefined;

    const visibleForeground = compositeForeground(
        colors.foreground,
        colors.background,
    );
    const normalizedForeground = roundToOpaqueSrgb(visibleForeground);
    if (meetsThreshold(normalizedForeground, colors.background, threshold)) {
        return formatHexColor(normalizedForeground);
    }

    const origin = oklchFromSrgb(visibleForeground);
    const towardBlack = searchLightness({
        origin,
        targetLightness: 0,
        background: colors.background,
        threshold,
    });
    const towardWhite = searchLightness({
        origin,
        targetLightness: 1,
        background: colors.background,
        threshold,
    });

    return chooseNearerCandidate(towardBlack, towardWhite);
}

function roundToOpaqueSrgb(color: RgbColor): ResolvedRgbColor {
    return {
        red: Math.round(color.red),
        green: Math.round(color.green),
        blue: Math.round(color.blue),
        alpha: 1,
    };
}

function searchLightness({
    origin,
    targetLightness,
    background,
    threshold,
}: {
    origin: OklchColor;
    targetLightness: number;
    background: ResolvedRgbColor;
    threshold: number;
}): PassingCandidate | undefined {
    const endpoint = srgbFromOklch({ ...origin, lightness: targetLightness });
    if (!meetsThreshold(endpoint, background, threshold)) return undefined;

    let low = 0;
    let high = 1;
    let passingHex = formatHexColor(endpoint);
    let passingFraction = 1;

    for (let step = 0; step < lightnessSearchStepCount; step += 1) {
        const fraction = (low + high) / 2;
        const lightness =
            origin.lightness + fraction * (targetLightness - origin.lightness);
        const candidate = srgbFromOklch({ ...origin, lightness });
        if (meetsThreshold(candidate, background, threshold)) {
            passingHex = formatHexColor(candidate);
            passingFraction = fraction;
            high = fraction;
        } else {
            low = fraction;
        }
    }

    return {
        hex: passingHex,
        lightnessDelta:
            passingFraction * Math.abs(targetLightness - origin.lightness),
    };
}

/** Lowercase `#rrggbb` for an 8-bit sRGB color. */
function formatHexColor(color: ResolvedRgbColor): string {
    return `#${[color.red, color.green, color.blue]
        .map((channel) => channel.toString(16).padStart(2, "0"))
        .join("")}`;
}

function meetsThreshold(
    foreground: ResolvedRgbColor,
    background: ResolvedRgbColor,
    threshold: number,
): boolean {
    const ratio = contrastRatio(foreground, background);
    return ratio !== undefined && ratio >= threshold;
}

function chooseNearerCandidate(
    towardBlack: PassingCandidate | undefined,
    towardWhite: PassingCandidate | undefined,
): string | undefined {
    if (towardBlack === undefined) return towardWhite?.hex;
    if (towardWhite === undefined) return towardBlack.hex;
    if (towardWhite.lightnessDelta < towardBlack.lightnessDelta) {
        return towardWhite.hex;
    }
    if (towardBlack.lightnessDelta < towardWhite.lightnessDelta) {
        return towardBlack.hex;
    }

    // An equal lightness move prefers the lighter color so the choice is stable.
    return towardWhite.hex;
}
