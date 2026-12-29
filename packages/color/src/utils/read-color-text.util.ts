import { namedColorByName } from "../data/named-colors.data.js";
import type { RgbChannelsType, RgbColorType } from "../types/color.type.js";
import { hslToRgb } from "./hsl.util.js";
import { oklabToSrgb } from "./oklab.util.js";
import type { OklabValuesType } from "./oklab.util.js";
import { fromOklch, wrapHue } from "./oklch.util.js";
import { clamp } from "./srgb.util.js";

/** A color read from text: its channels, clipped to sRGB, and the OKLab values when it was written in `oklch()` or `oklab()`. */
export type ColorTextType = Required<RgbColorType> & {
    oklab?: OklabValuesType;
};

/** The three channel texts of a color function, such as `255`, `0%` or `30deg`. */
type ComponentsType = [string, string, string];

/** A color function body split into its three channel texts and its alpha text. */
type BodyType = {
    components: ComponentsType;
    alpha: string | undefined;

    /** Comma syntax. Space syntax is the modern one. */
    legacy: boolean;
};

const hexPattern = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const functionPattern = /^(rgba?|hsla?|oklch|oklab)\((.*)\)$/is;

// A decimal point must be followed by a digit, so `5.` and `5.e1` are not numbers.
const numberPattern = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i;
const hueUnitPattern = /(?:deg|rad|grad|turn)$/i;

/**
 * Any character that cannot appear in a supported color, which is everything
 * except printable ASCII and the five CSS whitespace characters.
 *
 * Checking this first keeps `trim`, `\s` and `toLowerCase` to the CSS rules.
 * On their own they accept U+00A0 as whitespace and the Kelvin sign as `k`.
 */
const unsupportedCharacterPattern = /[^ -~\t\n\r\f]/;

/** Reads a CSS color in a notation `parseColor` documents, or `undefined` for any other text. */
export function readColorText(value: string): ColorTextType | undefined {
    if (unsupportedCharacterPattern.test(value)) return undefined;

    const text = value.trim();
    if (text.startsWith("#")) return parseHexColor(text);

    const match = functionPattern.exec(text);
    if (match !== null) {
        return parseFunctionColor(match[1]!.toLowerCase(), match[2]!);
    }

    return parseNamedColor(text);
}

/** Parses a `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa` color. */
function parseHexColor(text: string): Required<RgbColorType> | undefined {
    if (!hexPattern.test(text)) return undefined;

    const digits = text.slice(1);
    const full = digits.length < 6 ? digits.replace(/./g, "$&$&") : digits;
    // A missing alpha pair becomes `ff`, which is 1.
    const bits = Number.parseInt(full.padEnd(8, "f"), 16);

    return {
        red: bits >>> 24,
        green: (bits >>> 16) & 255,
        blue: (bits >>> 8) & 255,
        alpha: (bits & 255) / 255,
    };
}

/** Parses an `rgb`, `hsl`, `oklch` or `oklab` color from its lowercase function name and its body. */
function parseFunctionColor(
    name: string,
    bodyText: string,
): ColorTextType | undefined {
    const body = splitBody(bodyText);
    if (body === undefined) return undefined;

    const alpha = body.alpha === undefined ? 1 : readAmount(body.alpha, 1);
    if (alpha === undefined) return undefined;

    let channels: Omit<ColorTextType, "alpha"> | undefined;
    if (name.startsWith("rgb")) {
        channels = readRgbChannels(body.components, body.legacy);
    } else if (name.startsWith("hsl")) {
        channels = readHslChannels(body.components, body.legacy);
    } else if (!body.legacy) {
        channels = readOklabFunction(name === "oklch", body.components);
    }

    return channels && { ...channels, alpha: clamp(alpha, 0, 1) };
}

/** Parses a color name or `transparent`. */
function parseNamedColor(text: string): Required<RgbColorType> | undefined {
    const name = text.toLowerCase();
    if (name === "transparent") return { red: 0, green: 0, blue: 0, alpha: 0 };

    // A plain lookup would find an inherited name such as `constructor`.
    if (!Object.hasOwn(namedColorByName, name)) return undefined;

    const rgb = namedColorByName[name]!;

    return {
        red: (rgb >> 16) & 255,
        green: (rgb >> 8) & 255,
        blue: rgb & 255,
        alpha: 1,
    };
}

/** Splits a color function body into three channel texts and an optional alpha text, in comma or space syntax. */
function splitBody(body: string): BodyType | undefined {
    if (body.includes(",")) {
        const pieces = body.split(",").map((piece) => piece.trim());
        if (body.includes("/") || pieces.length < 3 || pieces.length > 4) {
            return undefined;
        }

        return {
            components: pieces.slice(0, 3) as ComponentsType,
            alpha: pieces[3],
            legacy: true,
        };
    }

    const [list, alpha, extra] = body.split("/");
    const components = list!.trim().split(/\s+/);
    if (extra !== undefined || components.length !== 3) return undefined;

    return {
        components: components as ComponentsType,
        alpha: alpha?.trim(),
        legacy: false,
    };
}

/** Reads a number, or a percentage that is `full` at 100%, or `undefined` when `text` is neither. */
function readAmount(text: string, full: number): number | undefined {
    if (!text.endsWith("%")) return readNumber(text);

    const amount = readNumber(text.slice(0, -1));

    return amount === undefined ? undefined : (amount / 100) * full;
}

/** Reads the three `rgb()` channels, each clamped to 0 to 255. */
function readRgbChannels(
    components: ComponentsType,
    legacy: boolean,
): RgbChannelsType | undefined {
    const percents = components.filter((text) => text.endsWith("%")).length;
    if (legacy && percents % 3 !== 0) return undefined;

    const [red, green, blue] = components.map((text) => readAmount(text, 255));
    if (red === undefined || green === undefined || blue === undefined) {
        return undefined;
    }

    return {
        red: clamp(red, 0, 255),
        green: clamp(green, 0, 255),
        blue: clamp(blue, 0, 255),
    };
}

/**
 * Reads the `hsl()` hue, saturation and lightness and converts them to
 * channels.
 *
 * @decision A saturation or lightness outside 0% to 100% is clamped to that range before the conversion, which is the color Chrome and Edge paint; converting the value as written and clipping each channel gives another color, such as a red of 255 in place of 204 for `hsl(0 150% 40%)`.
 */
function readHslChannels(
    [hueText, saturationText, lightnessText]: ComponentsType,
    legacy: boolean,
): RgbChannelsType | undefined {
    if (
        legacy &&
        !(saturationText.endsWith("%") && lightnessText.endsWith("%"))
    ) {
        return undefined;
    }

    const degrees = readHue(hueText);
    const saturation = readAmount(saturationText, 100);
    const lightness = readAmount(lightnessText, 100);
    if (
        degrees === undefined ||
        saturation === undefined ||
        lightness === undefined
    ) {
        return undefined;
    }

    return hslToRgb({
        hue: wrapHue(degrees),
        saturation: clamp(saturation, 0, 100),
        lightness: clamp(lightness, 0, 100),
    });
}

/** Reads `oklch()` or `oklab()` components as OKLab, and as channels clipped to 0 to 255. */
function readOklabFunction(
    isOklch: boolean,
    [lightnessText, secondText, thirdText]: ComponentsType,
): Omit<ColorTextType, "alpha"> | undefined {
    const amount = readAmount(lightnessText, 1);
    const second = readAmount(secondText, 0.4);
    const third = isOklch ? readHue(thirdText) : readAmount(thirdText, 0.4);
    if (amount === undefined || second === undefined || third === undefined) {
        return undefined;
    }

    const lightness = clamp(amount, 0, 1);
    const oklab = isOklch
        ? fromOklch({ lightness, chroma: Math.max(second, 0), hue: third })
        : { lightness, a: second, b: third };
    const rgb = oklabToSrgb(oklab);

    // A huge `a` or `b` can overflow to a channel that is not a number.
    return Number.isFinite(rgb.red + rgb.green + rgb.blue)
        ? { ...rgb, oklab }
        : undefined;
}

/** Reads a CSS number, or `undefined` when `text` is not one or is past the JavaScript number range. */
function readNumber(text: string): number | undefined {
    if (!numberPattern.test(text)) return undefined;

    const amount = Number(text);

    return Number.isFinite(amount) ? amount : undefined;
}

/** Reads a hue as degrees from a number with an optional `deg`, `rad`, `grad` or `turn` unit. */
function readHue(text: string): number | undefined {
    const unit = hueUnitPattern.exec(text)?.[0].toLowerCase();
    const amount = readNumber(
        unit === undefined ? text : text.slice(0, -unit.length),
    );
    if (amount === undefined) return undefined;

    let degrees = amount;
    if (unit === "turn") degrees *= 360;
    if (unit === "rad") degrees = (degrees / Math.PI) * 180;
    if (unit === "grad") degrees *= 0.9;

    // Checked after the conversion, which can overflow a finite number.
    return Number.isFinite(degrees) ? degrees : undefined;
}
