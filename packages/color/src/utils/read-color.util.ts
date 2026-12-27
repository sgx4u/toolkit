import { parseColor } from "../parse-color/parse-color.js";
import type { ColorInputType, RgbColorType } from "../types/color.type.js";

/** A color as it was passed, and the channels `readColor` read from it. */
export type ParsedColorType = {
    input: ColorInputType;
    channels: Required<RgbColorType>;
};

/** Reads a color argument into channels with an `alpha`: `undefined` for a string `parseColor` cannot read. */
export function readColor(
    color: ColorInputType,
): Required<RgbColorType> | undefined {
    if (typeof color === "string") return parseColor(color);

    return { ...color, alpha: color.alpha ?? 1 };
}

/** Reads every color in a list once, or `undefined` when a string is not a color. */
export function readColors(
    colors: readonly ColorInputType[],
): ParsedColorType[] | undefined {
    const parsed: ParsedColorType[] = [];
    for (const input of colors) {
        const channels = readColor(input);
        if (!channels) return undefined;
        parsed.push({ input, channels });
    }

    return parsed;
}
