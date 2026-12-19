/** Import one name and a bundler can drop the rest. */

export { getContrastRatio } from "./get-contrast-ratio/get-contrast-ratio.js";
export { getNearestPassingColor } from "./get-nearest-passing-color/get-nearest-passing-color.js";
export type { GetNearestPassingColorArgumentsType } from "./get-nearest-passing-color/get-nearest-passing-color.type.js";
export { getRelativeLuminance } from "./get-relative-luminance/get-relative-luminance.js";
export { getWcagContrastLevel } from "./get-wcag-contrast-level/get-wcag-contrast-level.js";
export type { GetWcagContrastLevelArgumentsType } from "./get-wcag-contrast-level/get-wcag-contrast-level.type.js";
export { meetsWcagContrast } from "./meets-wcag-contrast/meets-wcag-contrast.js";
export type { MeetsWcagContrastArgumentsType } from "./meets-wcag-contrast/meets-wcag-contrast.type.js";
export { parseColor } from "./parse-color/parse-color.js";

export type {
    ColorInputType,
    ColorPairType,
    RgbColorType,
} from "./types/color.type.js";
export type {
    WcagContrastLevelType,
    WcagContrastRatingType,
    WcagContrastUsageType,
} from "./types/wcag-contrast.type.js";
