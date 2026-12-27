import type { RgbChannelsType } from "../types/color.type.js";
import { linearizeChannel } from "./srgb.util.js";

/** Returns the WCAG 2.2 relative luminance of a color, from 0 to 1; `alpha` plays no part. */
export function relativeLuminance(color: RgbChannelsType): number {
    return (
        0.2126 * linearizeChannel(color.red) +
        0.7152 * linearizeChannel(color.green) +
        0.0722 * linearizeChannel(color.blue)
    );
}
