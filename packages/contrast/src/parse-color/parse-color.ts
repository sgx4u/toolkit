import type { RgbColor } from "./parse-color.type.js";
import { namedColorByName } from "./named-colors.js";
import { formatExpectedError } from "@sgx4u/internal";

const hexColorPattern = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/iu;
const colorFunctionPattern = /^(rgb|rgba|hsl|hsla)\((.*)\)$/isu;
/**
 * A CSS number token. A decimal point must be followed by a digit, so
 * `5.` and `5.e1` are not numbers.
 */
const cssNumberBody = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?`;
const cssNumberPattern = new RegExp(`^${cssNumberBody}$`, "iu");
const huePattern = new RegExp(`^(${cssNumberBody})(deg|rad|grad|turn)?$`, "iu");

/**
 * Any character that cannot appear in a supported color, which is everything
 * except printable ASCII and the five CSS whitespace characters.
 *
 * Checking this first keeps `trim`, `\s`, `toLowerCase`, and the `iu` patterns
 * to the CSS rules. On their own they accept U+00A0 as whitespace, the Kelvin
 * sign as `k`, and the long s as `s`.
 */
const unsupportedCharacterPattern = /[^ -~\t\n\r\f]/u;

type ParsedColor = RgbColor & { alpha: number };

type ColorFunctionParts = {
    channels: readonly [string, string, string];
    alpha: string | undefined;
    /** Comma syntax. Modern syntax separates components with spaces. */
    legacy: boolean;
};

/**
 * Parses a CSS sRGB color into channels from 0 to 255 and an alpha from 0 to 1.
 *
 * Channels are not rounded. A component past the sRGB range is clamped to
 * the color CSS displays, except a number past the JavaScript number range,
 * such as `1e309`, which is not a color. Hue wraps. Only CSS whitespace is
 * ignored, so a string with U+00A0 is not a color. `currentcolor`, system
 * colors, and other color spaces are not sRGB colors.
 *
 * @returns `undefined` when `value` is not a supported sRGB color.
 * @throws {TypeError} When `value` is not a string. The message names `value` and the received value.
 * @example
 * parseColor("#f00"); // { red: 255, green: 0, blue: 0, alpha: 1 }
 */
export function parseColor(value: string): ParsedColor | undefined {
    if (typeof value !== "string") {
        throw new TypeError(
            formatExpectedError("parseColor", "value", "a string", value),
        );
    }

    if (unsupportedCharacterPattern.test(value)) return undefined;

    const text = value.trim();
    if (text.startsWith("#")) return parseHexColor(text);
    if (text.endsWith(")") && text.includes("(")) {
        return parseFunctionalColor(text);
    }

    return parseNamedColor(text);
}

function parseHexColor(text: string): ParsedColor | undefined {
    if (!hexColorPattern.test(text)) return undefined;

    const digits = text.slice(1);
    const expanded =
        digits.length <= 4
            ? [...digits].map((digit) => `${digit}${digit}`).join("")
            : digits;
    const red = Number.parseInt(expanded.slice(0, 2), 16);
    const green = Number.parseInt(expanded.slice(2, 4), 16);
    const blue = Number.parseInt(expanded.slice(4, 6), 16);
    const alpha =
        expanded.length === 8
            ? Number.parseInt(expanded.slice(6, 8), 16) / 255
            : 1;

    return { red, green, blue, alpha };
}

function parseFunctionalColor(text: string): ParsedColor | undefined {
    const match = colorFunctionPattern.exec(text);
    if (match === null) return undefined;

    const name = (match[1] as string).toLowerCase();
    const body = match[2] as string;

    const parts = splitColorFunctionBody(body);
    if (parts === undefined) return undefined;
    if (name === "rgb" || name === "rgba") return parseRgbFunction(parts);

    return parseHslFunction(parts);
}

function parseNamedColor(text: string): ParsedColor | undefined {
    const name = text.toLowerCase();
    if (!/^[a-z]+$/u.test(name)) return undefined;
    if (name === "transparent") {
        return { red: 0, green: 0, blue: 0, alpha: 0 };
    }

    // `constructor` is all letters, and a plain lookup finds the inherited one.
    if (!Object.hasOwn(namedColorByName, name)) return undefined;

    const hexValue = namedColorByName[name] as number;
    return {
        red: (hexValue >> 16) & 255,
        green: (hexValue >> 8) & 255,
        blue: hexValue & 255,
        alpha: 1,
    };
}

function splitColorFunctionBody(body: string): ColorFunctionParts | undefined {
    const trimmed = body.trim();
    if (trimmed.length === 0) return undefined;

    if (trimmed.includes(",")) {
        if (trimmed.includes("/")) return undefined;

        const pieces = trimmed.split(",").map((piece) => piece.trim());
        if (pieces.some((piece) => piece.length === 0 || /\s/u.test(piece))) {
            return undefined;
        }

        const red = pieces[0];
        const green = pieces[1];
        const blue = pieces[2];
        if (
            red === undefined ||
            green === undefined ||
            blue === undefined ||
            pieces.length > 4
        ) {
            return undefined;
        }

        return {
            channels: [red, green, blue],
            alpha: pieces[3],
            legacy: true,
        };
    }

    const slashPieces = trimmed.split("/");
    if (slashPieces.length > 2) return undefined;

    const channelText = slashPieces[0] as string;

    const channels = channelText
        .trim()
        .split(/\s+/u)
        .filter((channel) => channel.length > 0);
    const red = channels[0];
    const green = channels[1];
    const blue = channels[2];
    if (
        red === undefined ||
        green === undefined ||
        blue === undefined ||
        channels.length > 3
    ) {
        return undefined;
    }

    if (slashPieces.length === 1) {
        return {
            channels: [red, green, blue],
            alpha: undefined,
            legacy: false,
        };
    }

    const alphaText = slashPieces[1] as string;

    const alpha = alphaText.trim();
    if (alpha.length === 0 || /\s/u.test(alpha)) return undefined;

    return { channels: [red, green, blue], alpha, legacy: false };
}

function parseRgbFunction(parts: ColorFunctionParts): ParsedColor | undefined {
    const red = readRgbChannel(parts.channels[0]);
    const green = readRgbChannel(parts.channels[1]);
    const blue = readRgbChannel(parts.channels[2]);
    if (red === undefined || green === undefined || blue === undefined) {
        return undefined;
    }

    if (parts.legacy && (red.kind !== green.kind || green.kind !== blue.kind)) {
        return undefined;
    }

    const alpha = parts.alpha === undefined ? 1 : readAlpha(parts.alpha);
    if (alpha === undefined) return undefined;

    return { red: red.value, green: green.value, blue: blue.value, alpha };
}

function parseHslFunction(parts: ColorFunctionParts): ParsedColor | undefined {
    const hue = readHueDegrees(parts.channels[0]);
    const saturation = readSaturationOrLightness(
        parts.channels[1],
        !parts.legacy,
    );
    const lightness = readSaturationOrLightness(
        parts.channels[2],
        !parts.legacy,
    );
    if (
        hue === undefined ||
        saturation === undefined ||
        lightness === undefined
    ) {
        return undefined;
    }

    const alpha = parts.alpha === undefined ? 1 : readAlpha(parts.alpha);
    if (alpha === undefined) return undefined;

    return { ...hslToSrgbChannels(hue, saturation, lightness), alpha };
}

type RgbChannel = {
    value: number;
    kind: "number" | "percent";
};

function readRgbChannel(text: string): RgbChannel | undefined {
    const percentage = text.endsWith("%");
    const amount = readCssNumber(percentage ? text.slice(0, -1) : text);
    if (amount === undefined) return undefined;

    const scaled = percentage ? (amount / 100) * 255 : amount;
    return {
        value: clampToRange(scaled, 0, 255),
        kind: percentage ? "percent" : "number",
    };
}

function readAlpha(text: string): number | undefined {
    const percentage = text.endsWith("%");
    const amount = readCssNumber(percentage ? text.slice(0, -1) : text);
    if (amount === undefined) return undefined;

    const scaled = percentage ? amount / 100 : amount;
    return clampToRange(scaled, 0, 1);
}

function readHueDegrees(text: string): number | undefined {
    const match = huePattern.exec(text);
    if (match === null) return undefined;

    const unit = match[2]?.toLowerCase();
    let degrees = Number(match[1]);
    if (unit === "turn") degrees *= 360;
    if (unit === "rad") degrees = (degrees / Math.PI) * 180;
    if (unit === "grad") degrees *= 0.9;

    // Checked after the conversion, which can overflow a finite number.
    return Number.isFinite(degrees) ? degrees : undefined;
}

/**
 * Saturation and lightness use the 0 to 100 scale.
 *
 * A percentage and a bare number mean the same amount. Legacy comma syntax
 * accepts only percentages. The result is 0 to 1.
 */
function readSaturationOrLightness(
    text: string,
    allowNumber: boolean,
): number | undefined {
    const percentage = text.endsWith("%");
    if (!percentage && !allowNumber) return undefined;

    const amount = readCssNumber(percentage ? text.slice(0, -1) : text);
    if (amount === undefined) return undefined;

    return clampToRange(amount, 0, 100) / 100;
}

function hslToSrgbChannels(
    hueDegrees: number,
    saturation: number,
    lightness: number,
): Pick<RgbColor, "red" | "green" | "blue"> {
    const hue = wrapHueDegrees(hueDegrees);
    const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
    const hueSector = hue / 60;
    const secondComponent = chroma * (1 - Math.abs((hueSector % 2) - 1));
    let redComponent = 0;
    let greenComponent = 0;
    let blueComponent = 0;

    if (hueSector < 1) {
        redComponent = chroma;
        greenComponent = secondComponent;
    } else if (hueSector < 2) {
        redComponent = secondComponent;
        greenComponent = chroma;
    } else if (hueSector < 3) {
        greenComponent = chroma;
        blueComponent = secondComponent;
    } else if (hueSector < 4) {
        greenComponent = secondComponent;
        blueComponent = chroma;
    } else if (hueSector < 5) {
        redComponent = secondComponent;
        blueComponent = chroma;
    } else {
        redComponent = chroma;
        blueComponent = secondComponent;
    }

    const matchLightness = lightness - chroma / 2;
    return {
        red: clampToRange((redComponent + matchLightness) * 255, 0, 255),
        green: clampToRange((greenComponent + matchLightness) * 255, 0, 255),
        blue: clampToRange((blueComponent + matchLightness) * 255, 0, 255),
    };
}

function readCssNumber(text: string): number | undefined {
    if (!cssNumberPattern.test(text)) return undefined;

    const amount = Number(text);
    if (!Number.isFinite(amount)) return undefined;

    return amount;
}

function clampToRange(value: number, lower: number, upper: number): number {
    if (value < lower) return lower;
    if (value > upper) return upper;
    return value;
}

function wrapHueDegrees(degrees: number): number {
    const wrapped = degrees % 360;
    if (wrapped < 0) return wrapped + 360;
    return wrapped + 0;
}
