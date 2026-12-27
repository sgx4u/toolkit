import type { RgbColorType } from "../types/color.type.js";

/** A step of a set of shades, from 50 (lightest) to 950 (darkest). */
export type ShadeStepType =
    50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950;

/** The color of every step of a set of shades. */
export type ColorShadesType = Record<ShadeStepType, Required<RgbColorType>>;
